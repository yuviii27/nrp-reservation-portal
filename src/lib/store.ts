import { CLASSES, STATIONS, STATION_MAP, TRAIN_MAP, TRAINS } from "@/config/norsConfig";
import { createJsonStorage, mutateJson } from "./jsonStorage";
import { loadTrainConfig } from "./trainStore";
import type { Booking, ClassCode, Passenger, Quota } from "./types";
import {
  addDays,
  availabilityLabel,
  availabilityTone,
  classCapacity,
  classCoaches,
  coachLayout,
  quotaAdjustedCapacity,
  RAC_LIMIT,
  todayIST,
  trainRunsOn,
} from "./rail";

interface StoreData {
  version: number;
  seededDates: string[];
  bookings: Booking[];
}

const storage = createJsonStorage("bookings.json");
const SEED_DAYS = 0;

const globalStore = globalThis as typeof globalThis & {
  __nrpStore?: StoreData;
  __nrpVersion?: string | null;
};
let cache: StoreData | null = null;

function emptyStore(): StoreData {
  return { version: 1, seededDates: [], bookings: [] };
}

function parseStore(text: string | null): StoreData {
  if (!text) return emptyStore();
  try {
    const parsed = JSON.parse(text) as Partial<StoreData>;
    return {
      version: parsed.version ?? 1,
      seededDates: Array.isArray(parsed.seededDates) ? parsed.seededDates : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    };
  } catch {
    return emptyStore();
  }
}

function remember(data: StoreData, version: string | null) {
  cache = data;
  globalStore.__nrpStore = data;
  globalStore.__nrpVersion = version;
}

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const FIRST = [
  "simar", "raghav", "manik", "gurpreet", "jasleen", "harleen", "navjot", "arjun", "kiran", "manpreet",
  "simran", "amandeep", "rupinder", "sukhdeep", "jasmeet", "parminder", "gurleen", "inderjit", "sahil", "neha",
  "karan", "rohit", "anmol", "deepak", "priya", "ishaan", "tanya", "vikram", "sneha", "aditya",
];
const TAIL = ["pb", "ldh", "asr", "juc", "umb", "07", "11", "22", "99", "x", "yt", "rbx"];
const DISPLAY = [
  "Simar Sandhu", "Raghav Mehta", "Manik Sharma", "Gurpreet Singh", "Jasleen Kaur", "Harleen Gill",
  "Navjot Brar", "Arjun Sethi", "Kiran Bedi", "Manpreet Kaur", "Simran Dhillon", "Amandeep Singh",
  "Rupinder Rana", "Sukhdeep Bajwa", "Jasmeet Sidhu", "Parminder Grewal", "Gurleen Chahal", "Inderjit Singh",
  "Sahil Kapoor", "Neha Verma", "Karan Malhotra", "Rohit Khanna", "Anmol Preet", "Deepak Yadav",
  "Priya Nair", "Ishaan Roy", "Tanya Gupta", "Vikram Rathore", "Sneha Iyer", "Aditya Rao",
];

function usernameFor(rand: () => number): string {
  const f = FIRST[Math.floor(rand() * FIRST.length)];
  const t = TAIL[Math.floor(rand() * TAIL.length)];
  return `${f}_${t}${Math.floor(rand() * 90 + 10)}`;
}

function displayFor(rand: () => number): string {
  return DISPLAY[Math.floor(rand() * DISPLAY.length)];
}

function makeSeedBooking(
  rand: () => number,
  trainNo: string,
  date: string,
  classCode: ClassCode,
  coach: string,
  seats: number[],
  status: "CNF" | "RAC" | "WL",
  serial: number,
): Booking {
  const train = TRAIN_MAP[trainNo];
  const first = train.stops[0];
  const last = train.stops[train.stops.length - 1];
  const quota: Quota = rand() > 0.96 ? "NORS STAFF DUTY PASS" : rand() > 0.85 ? "TATKAL" : "GENERAL";
  const passengers: Passenger[] = seats.map((seat, idx) => ({
    name: displayFor(rand),
    roblox: usernameFor(rand),
    age: 18 + Math.floor(rand() * 40),
    gender: rand() > 0.5 ? "M" : "F",
    berthPreference: "No Preference",
    meal: train.pantry ? (rand() > 0.3 ? "Veg Meal" : "Non-Veg Meal") : "Opt-Out (No Food)",
    seat: status === "CNF" ? seat : null,
    coach: status === "CNF" ? coach : null,
    coachPosition: status === "CNF" ? train.composition.findIndex((c) => c.code === coach) + 1 : null,
    status: status === "CNF" ? "CNF" : status === "RAC" ? `RAC ${serial + idx}` : `GNWL${serial + idx}/WL${serial + idx}`,
    currentStatus: status === "CNF" ? "CNF" : status === "RAC" ? `RAC ${serial + idx}` : `GNWL${serial + idx}/WL${serial + idx}`,
    tte: rand() > 0.7 ? "checked" : null,
  }));
  const created = new Date(`${addDays(date, -Math.floor(rand() * 12 + 1))}T${String(6 + Math.floor(rand() * 14)).padStart(2, "0")}:${String(Math.floor(rand() * 60)).padStart(2, "0")}:00.000Z`);
  return {
    pnr: String(2000000000 + Math.floor(rand() * 799999999)),
    trainNo,
    trainName: train.name,
    date,
    classCode,
    quota,
    from: first.code,
    to: last.code,
    boarding: first.code,
    boardingPlatform: first.platform,
    boardingDep: first.dep ?? "00:00",
    passengers,
    fare: 0,
    txnId: `NRP${String(Math.floor(rand() * 1e10)).padStart(10, "0")}`,
    createdAt: created.toISOString(),
    contact: `${usernameFor(rand)}@nrp.virtual`,
    options: {
      autoUpgrade: false,
      vikalp: false,
      lowerOnly: false,
      sameCoach: false,
      staffPassId: quota === "NORS STAFF DUTY PASS" ? `NRP-DUTY-${String(Math.floor(rand() * 9000) + 1000)}` : null,
    },
    status: "active",
    source: "seed",
    approvalStatus: quota === "NORS STAFF DUTY PASS" ? "pending" : "approved",
  };
}

function seedDate(date: string, existing: Set<string>): Booking[] {
  const out: Booking[] = [];
  for (const train of TRAINS) {
    if (!trainRunsOn(train, date)) continue;
    for (const cls of train.classes) {
      const coaches = classCoaches(train, cls);
      const layout = coachLayout(cls);
      for (const coach of coaches) {
        const rand = mulberry32(hash(`${date}|${train.number}|${coach.code}`));
        const target = 15 + Math.floor(rand() * 6);
        const allSeats = layout.bays.flatMap((b) => b.seats.map((s) => s.no));
        const picked = new Set<number>();
        while (picked.size < target) picked.add(allSeats[Math.floor(rand() * allSeats.length)]);
        const seatList = [...picked];
        let cursor = 0;
        let serial = 0;
        while (cursor < seatList.length) {
          const size = Math.min(1 + Math.floor(rand() * 3), seatList.length - cursor);
          const chunk = seatList.slice(cursor, cursor + size);
          cursor += size;
          serial += 1;
          let pnr = String(2000000000 + Math.floor(rand() * 799999999));
          while (existing.has(pnr)) pnr = String(2000000000 + Math.floor(rand() * 799999999));
          existing.add(pnr);
          const booking = makeSeedBooking(rand, train.number, date, cls, coach.code, chunk, "CNF", serial);
          booking.pnr = pnr;
          out.push(booking);
        }
        if (rand() > 0.62) {
          const racPnr = String(2000000000 + Math.floor(rand() * 799999999));
          if (!existing.has(racPnr)) {
            existing.add(racPnr);
            out.push(makeSeedBooking(rand, train.number, date, cls, coach.code, [0], "RAC", 1));
            out[out.length - 1].pnr = racPnr;
          }
        }
      }
    }
  }
  return out;
}

export async function loadStore(): Promise<StoreData> {
  await loadTrainConfig();
  let snapshot;
  try {
    snapshot = await storage.read();
  } catch (error) {
    console.error("store read failed", error);
    if (cache) return cache;
    if (globalStore.__nrpStore) {
      cache = globalStore.__nrpStore;
      return cache;
    }
    snapshot = { text: null, version: null };
  }
  if (cache && snapshot.version && globalStore.__nrpVersion === snapshot.version) return cache;
  if (globalStore.__nrpStore && snapshot.version && globalStore.__nrpVersion === snapshot.version) {
    cache = globalStore.__nrpStore;
    return cache;
  }
  cache = parseStore(snapshot.text);
  if (cache.version < 2) {
    try {
      await purgeDemoBookings("seeds");
      return cache!;
    } catch (error) {
      console.error("legacy booking cleanup failed", error);
    }
  }
  seedInto(cache);
  globalStore.__nrpStore = cache;
  globalStore.__nrpVersion = snapshot.version;
  return cache;
}

function seedInto(data: StoreData) {
  const today = todayIST();
  const wanted = Array.from({ length: SEED_DAYS }, (_, i) => addDays(today, i));
  const missing = wanted.filter((d) => !data.seededDates.includes(d));
  if (missing.length === 0) return;
  const existing = new Set(data.bookings.map((b) => b.pnr));
  for (const date of missing) {
    data.bookings.push(...seedDate(date, existing));
    data.seededDates.push(date);
  }
  data.seededDates = data.seededDates.slice(-14);
}

const TEST_USERNAMES = new Set([
  "single_test",
  "soak_test",
  "conc_test",
  "detail_test",
  "cause_test",
  "lock_test",
  "final_check",
  "final_check_29",
]);

function isTestBooking(booking: Booking) {
  const usernames = booking.passengers.map((p) => p.roblox.toLowerCase());
  if (usernames.length && usernames.every((u) => TEST_USERNAMES.has(u) || /^(soak|conc|booking_soak|test)_/.test(u))) {
    return true;
  }
  return /^(single|soak|conc|detail|cause|lock|final|test|dummy)[a-z0-9._-]*@nrp\.virtual$/i.test(booking.contact);
}

function legacySeedPnrs(dates: string[]): Set<string> {
  const pnrs = new Set<string>();
  const existing = new Set<string>();
  for (const date of dates) {
    for (const booking of seedDate(date, existing)) pnrs.add(booking.pnr);
  }
  return pnrs;
}

export interface PurgeResult {
  removedSeeds: number;
  removedTests: number;
  remaining: number;
}

export async function purgeDemoBookings(mode: "seeds" | "all" = "seeds"): Promise<PurgeResult> {
  let removedSeeds = 0;
  let removedTests = 0;
  const { data, version } = await mutateJson(storage, parseStore, (current) => {
    const seeds = mode === "seeds" ? legacySeedPnrs(current.seededDates) : new Set<string>();
    const kept: Booking[] = [];
    for (const booking of current.bookings) {
      const seed = booking.source === "seed" || seeds.has(booking.pnr);
      const test = isTestBooking(booking);
      if (mode === "all" || seed || test) {
        if (seed) removedSeeds += 1;
        else if (test) removedTests += 1;
        continue;
      }
      kept.push(booking);
    }
    current.bookings = kept;
    current.seededDates = [];
    current.version = 2;
    return current;
  });
  remember(data, version);
  return { removedSeeds, removedTests, remaining: data.bookings.length };
}

export function allBookings(): Booking[] {
  return cache?.bookings ?? [];
}

export function bookingsFor(trainNo: string, date: string): Booking[] {
  return (cache?.bookings ?? []).filter((b) => b.trainNo === trainNo && b.date === date && b.status === "active");
}

export interface Occupant {
  pnr: string;
  name: string;
  roblox: string;
  status: string;
  coach: string;
  seat: number;
  tte: "checked" | "ntu" | null;
}

export function occupancyFor(trainNo: string, date: string): Map<string, Occupant> {
  const map = new Map<string, Occupant>();
  for (const b of bookingsFor(trainNo, date)) {
    for (const p of b.passengers) {
      if (p.seat !== null && p.coach) {
        map.set(`${p.coach}|${p.seat}`, {
          pnr: b.pnr,
          name: p.name,
          roblox: p.roblox,
          status: p.currentStatus,
          coach: p.coach,
          seat: p.seat,
          tte: p.tte,
        });
      }
    }
  }
  return map;
}

export function classCounts(trainNo: string, classCode: ClassCode, date: string) {
  let booked = 0;
  let rac = 0;
  let wl = 0;
  for (const b of bookingsFor(trainNo, date)) {
    if (b.classCode !== classCode) continue;
    for (const p of b.passengers) {
      if (p.currentStatus === "CNF" && p.seat !== null) booked += 1;
      else if (p.currentStatus.startsWith("RAC")) rac += 1;
      else if (p.currentStatus.includes("WL")) wl += 1;
    }
  }
  return { booked, rac, wl };
}

export interface ClassAvailability {
  classCode: ClassCode;
  capacity: number;
  booked: number;
  rac: number;
  wl: number;
  available: number;
  label: string;
  tone: "green" | "amber" | "red";
}

export function classAvailability(
  trainNo: string,
  classCode: ClassCode,
  date: string,
  quota: string = "GENERAL",
): ClassAvailability {
  const train = TRAIN_MAP[trainNo];
  const base = classCapacity(train, classCode);
  const capacity = quotaAdjustedCapacity(base, quota);
  const { booked, rac, wl } = classCounts(trainNo, classCode, date);
  const available = Math.max(0, capacity - booked);
  return {
    classCode,
    capacity,
    booked,
    rac,
    wl,
    available,
    label: availabilityLabel(available, rac, wl),
    tone: availabilityTone(available, rac),
  };
}

export function availabilityRange(trainNo: string, classCode: ClassCode, startDate: string, days: number, quota: string) {
  const train = TRAIN_MAP[trainNo];
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(startDate, i);
    if (!trainRunsOn(train, date)) {
      return { date, label: "TRAIN NOT RUNNING", tone: "muted" as const, available: 0, rac: 0, wl: 0 };
    }
    const a = classAvailability(trainNo, classCode, date, quota);
    return { date, label: a.label, tone: a.tone, available: a.available, rac: a.rac, wl: a.wl };
  });
}

export async function getBooking(pnr: string): Promise<Booking | undefined> {
  const data = await loadStore();
  const digits = pnr.replace(/\D/g, "");
  return data.bookings.find((b) => b.pnr === digits);
}

export async function addBooking(booking: Booking): Promise<Booking> {
  const { data, version } = await mutateJson(storage, parseStore, (current) => {
    seedInto(current);
    if (!current.bookings.some((b) => b.pnr === booking.pnr)) current.bookings.push(booking);
    return current;
  });
  remember(data, version);
  return booking;
}

export async function mutateBooking(pnr: string, mutator: (b: Booking) => void): Promise<Booking | undefined> {
  const digits = pnr.replace(/\D/g, "");
  const { data, version } = await mutateJson(storage, parseStore, (current) => {
    seedInto(current);
    const booking = current.bookings.find((b) => b.pnr === digits);
    if (booking) mutator(booking);
    return current;
  });
  remember(data, version);
  return data.bookings.find((b) => b.pnr === digits);
}

export async function pnrExists(pnr: string): Promise<boolean> {
  const data = await loadStore();
  return data.bookings.some((b) => b.pnr === pnr);
}

export async function stats() {
  const data = await loadStore();
  const active = data.bookings.filter((b) => b.status === "active");
  const passengers = active.reduce((n, b) => n + b.passengers.length, 0);
  const today = todayIST();
  const todays = active.filter((b) => b.date === today);
  return {
    pnrs: active.length,
    pnrsToday: todays.length,
    passengers,
    stations: STATIONS.length,
    trains: TRAINS.length,
    coaches: TRAINS.reduce((n, t) => n + t.composition.filter((c) => c.kind === "coach").length, 0),
    classes: Object.keys(CLASSES).length,
    racLimit: RAC_LIMIT,
    stationsList: STATIONS.map((s) => ({ code: s.code, name: s.name })),
    stationNotes: Object.fromEntries(STATIONS.map((s) => [s.code, STATION_MAP[s.code].note])),
  };
}

export async function samplePnr(): Promise<string> {
  const data = await loadStore();
  const today = todayIST();
  const pool = data.bookings.filter(
    (b) => b.status === "active" && b.date === today && b.passengers.some((p) => p.currentStatus === "CNF"),
  );
  return pool[0]?.pnr ?? "";
}

export async function findBookingsByQuery(query: string): Promise<Booking[]> {
  const data = await loadStore();
  const q = query.trim().toLowerCase().replace(/^@/, "");
  if (!q) return [];
  const digits = q.replace(/\D/g, "");
  return data.bookings.filter(
    (b) =>
      (digits.length >= 4 && b.pnr.includes(digits)) ||
      b.passengers.some((p) => p.roblox.toLowerCase().includes(q)),
  );
}

export async function classBookingRows(trainNo: string, date: string) {
  const train = TRAIN_MAP[trainNo];
  return train.classes.map((cls) => ({
    ...classAvailability(trainNo, cls, date),
    className: CLASSES[cls].label,
  }));
}
