import { TIMETABLE_VERSION, TRAIN_MAP, TRAINS } from "@/config/norsConfig";
import type { Stop, Train } from "./types";
import { createJsonStorage, mutateJson } from "./jsonStorage";

export interface TrainStopInput {
  code: string;
  arr: string | null;
  dep: string | null;
  day: number;
  distance: number;
  platform: string;
  halt?: number;
}

export interface TrainConfigInput {
  number: string;
  name: string;
  loco: string;
  rake: string;
  speed: number;
  runsOn: number[];
  pantry: boolean;
  tagline: string;
  stops: TrainStopInput[];
}

export interface TrainOverride extends TrainConfigInput {
  updatedAt: string;
  updatedBy: string;
}

export interface TrainConfigStore {
  version: number;
  baseVersion: number;
  overrides: Record<string, TrainOverride>;
  updatedAt: string | null;
  updatedBy: string | null;
}

export class TrainConfigError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "TrainConfigError";
    this.status = status;
  }
}

const storage = createJsonStorage("trains.json");
const DEFAULT_TRAINS: Train[] = JSON.parse(JSON.stringify(TRAINS)) as Train[];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

let cache: TrainConfigStore | null = null;
let cacheAt = 0;

function emptyConfig(): TrainConfigStore {
  return { version: 1, baseVersion: TIMETABLE_VERSION, overrides: {}, updatedAt: null, updatedBy: null };
}

function parseConfig(text: string | null): TrainConfigStore {
  if (!text) return emptyConfig();
  try {
    const parsed = JSON.parse(text) as Partial<TrainConfigStore>;
    if (parsed.baseVersion !== TIMETABLE_VERSION) return emptyConfig();
    return {
      version: 1,
      baseVersion: TIMETABLE_VERSION,
      overrides: parsed.overrides && typeof parsed.overrides === "object" ? parsed.overrides : {},
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
      updatedBy: typeof parsed.updatedBy === "string" ? parsed.updatedBy : null,
    };
  } catch {
    return emptyConfig();
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function applyConfig(config: TrainConfigStore) {
  for (const base of DEFAULT_TRAINS) {
    const target = TRAIN_MAP[base.number];
    if (!target) continue;
    const override = config.overrides[base.number];
    const merged = clone(base);
    if (override) {
      merged.name = override.name;
      merged.loco = override.loco;
      merged.rake = override.rake;
      merged.speed = override.speed;
      merged.runsOn = [...override.runsOn];
      merged.pantry = override.pantry;
      merged.tagline = override.tagline;
      merged.stops = clone(override.stops) as Stop[];
    }
    Object.assign(target, merged);
  }
}

export async function loadTrainConfig(force = false): Promise<TrainConfigStore> {
  if (!force && cache && Date.now() - cacheAt < 2_000) {
    applyConfig(cache);
    return cache;
  }
  try {
    const snapshot = await storage.read();
    cache = parseConfig(snapshot.text);
    cacheAt = Date.now();
  } catch (error) {
    console.error("train config read failed", error);
    cache = cache ?? emptyConfig();
  }
  applyConfig(cache);
  return cache;
}

function cleanText(value: unknown, label: string, min: number, max: number): string {
  if (typeof value !== "string") throw new TrainConfigError(`${label} is required.`);
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length < min || text.length > max) {
    throw new TrainConfigError(`${label} must be between ${min} and ${max} characters.`);
  }
  return text;
}

function cleanTime(value: unknown, label: string): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !TIME_RE.test(value)) {
    throw new TrainConfigError(`${label} must be a valid 24-hour time (HH:MM).`);
  }
  return value;
}

function cleanStop(raw: unknown, base: Stop, index: number, total: number): TrainStopInput {
  if (!raw || typeof raw !== "object") throw new TrainConfigError(`Stop ${index + 1} is invalid.`);
  const stop = raw as Partial<TrainStopInput>;
  if (stop.code !== base.code) throw new TrainConfigError("Station order cannot be changed from the train editor.");
  const arr = cleanTime(stop.arr, `${base.code} arrival`);
  const dep = cleanTime(stop.dep, `${base.code} departure`);
  if (index === 0 && dep === null) throw new TrainConfigError(`${base.code} needs a departure time.`);
  if (index > 0 && arr === null) throw new TrainConfigError(`${base.code} needs an arrival time.`);
  if (index < total - 1 && dep === null) throw new TrainConfigError(`${base.code} needs a departure time.`);
  const day = Number(stop.day ?? base.day);
  if (!Number.isInteger(day) || day < 0 || day > 2) throw new TrainConfigError(`${base.code} day must be 0, 1 or 2.`);
  const distance = Number(stop.distance ?? base.distance);
  if (!Number.isFinite(distance) || distance < 0 || distance > 5000) {
    throw new TrainConfigError(`${base.code} distance must be between 0 and 5000 km.`);
  }
  const platform = cleanText(stop.platform ?? base.platform, `${base.code} platform`, 1, 4);
  const halt = Number(stop.halt ?? base.halt ?? 0);
  if (!Number.isFinite(halt) || halt < 0 || halt > 60) {
    throw new TrainConfigError(`${base.code} halt must be between 0 and 60 minutes.`);
  }
  return { code: base.code, arr, dep, day, distance: Math.round(distance), platform, halt: Math.round(halt) };
}

function validateSchedule(stops: TrainStopInput[]) {
  let previous = -1;
  for (const stop of stops) {
    const arr = stop.arr ? Number(stop.arr.slice(0, 2)) * 60 + Number(stop.arr.slice(3)) + stop.day * 1440 : null;
    const dep = stop.dep ? Number(stop.dep.slice(0, 2)) * 60 + Number(stop.dep.slice(3)) + stop.day * 1440 : null;
    if (arr !== null && dep !== null && dep < arr) {
      throw new TrainConfigError(`${stop.code} departure cannot be before arrival.`);
    }
    const first = arr ?? dep;
    if (first !== null && first < previous) {
      throw new TrainConfigError(`${stop.code} time is earlier than the previous stop.`);
    }
    if (dep !== null) previous = dep;
    else if (arr !== null) previous = arr;
  }
}

function normalizeInput(raw: unknown): TrainConfigInput {
  if (!raw || typeof raw !== "object") throw new TrainConfigError("Train details are required.");
  const input = raw as Partial<TrainConfigInput>;
  const number = typeof input.number === "string" ? input.number.trim() : "";
  const base = DEFAULT_TRAINS.find((t) => t.number === number);
  if (!base) throw new TrainConfigError("Unknown train number.", 404);
  const runsOn = Array.isArray(input.runsOn) ? [...new Set(input.runsOn.map(Number))].sort() : [];
  if (!runsOn.length || runsOn.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
    throw new TrainConfigError("Choose at least one running day.");
  }
  const speed = Number(input.speed);
  if (!Number.isFinite(speed) || speed < 40 || speed > 200) {
    throw new TrainConfigError("Speed must be between 40 and 200 km/h.");
  }
  if (!Array.isArray(input.stops) || input.stops.length !== base.stops.length) {
    throw new TrainConfigError("The train route must contain the same stations in the same order.");
  }
  const stops = input.stops.map((stop, index) => cleanStop(stop, base.stops[index], index, base.stops.length));
  validateSchedule(stops);
  return {
    number,
    name: cleanText(input.name, "Train name", 3, 80),
    loco: cleanText(input.loco, "Locomotive", 2, 60),
    rake: cleanText(input.rake, "Rake type", 2, 80),
    speed: Math.round(speed),
    runsOn,
    pantry: Boolean(input.pantry),
    tagline: cleanText(input.tagline ?? "", "Tagline", 0, 160),
    stops,
  };
}

export async function saveTrainConfig(raw: unknown, actor: string): Promise<TrainConfigStore> {
  const input = normalizeInput(raw);
  const { data } = await mutateJson(storage, parseConfig, (current) => {
    current.overrides[input.number] = {
      ...input,
      updatedAt: new Date().toISOString(),
      updatedBy: actor,
    };
    current.updatedAt = new Date().toISOString();
    current.updatedBy = actor;
    return current;
  });
  cache = data;
  cacheAt = Date.now();
  applyConfig(data);
  return data;
}

export async function resetTrainConfig(number: string, actor: string): Promise<TrainConfigStore> {
  if (!TRAIN_MAP[number]) throw new TrainConfigError("Unknown train number.", 404);
  const { data } = await mutateJson(storage, parseConfig, (current) => {
    delete current.overrides[number];
    current.updatedAt = new Date().toISOString();
    current.updatedBy = actor;
    return current;
  });
  cache = data;
  cacheAt = Date.now();
  applyConfig(data);
  return data;
}

export function isCustomTrain(config: TrainConfigStore, number: string): boolean {
  return Boolean(config.overrides[number]);
}
