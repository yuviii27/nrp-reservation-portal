import { CLASSES, STATION_MAP, TRAIN_MAP } from "@/config/norsConfig";
import type { ClassCode, SeatType, Stop, Train } from "./types";

export const RAC_LIMIT = 12;
const IST_OFFSET_MIN = 330;

export function todayIST(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + (IST_OFFSET_MIN + now.getTimezoneOffset()) * 60000);
  return ist.toISOString().slice(0, 10);
}

export function addDays(dateISO: string, days: number): string {
  const d = new Date(`${dateISO}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDateLong(dateISO: string): string {
  const d = new Date(`${dateISO}T00:00:00Z`);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function dayName(dateISO: string): string {
  return new Date(`${dateISO}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short",
    timeZone: "UTC",
  });
}

export function trainRunsOn(train: Train, dateISO: string): boolean {
  return train.runsOn.includes(new Date(`${dateISO}T00:00:00Z`).getUTCDay());
}

export function minutesOf(time: string | null): number | null {
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function fmtDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export function journeyMinutes(from: Stop, to: Stop): number {
  const dep = minutesOf(from.dep ?? from.arr);
  const arr = minutesOf(to.arr ?? to.dep);
  if (dep === null || arr === null) return 0;
  const diff = arr - dep + (to.day - from.day) * 1440;
  return diff > 0 ? diff : 0;
}

export function routeSlice(train: Train, from: string, to: string): { from: Stop; to: Stop; stops: Stop[] } | null {
  const i = train.stops.findIndex((s) => s.code === from);
  const j = train.stops.findIndex((s) => s.code === to);
  if (i < 0 || j < 0 || j <= i) return null;
  return { from: train.stops[i], to: train.stops[j], stops: train.stops.slice(i, j + 1) };
}

export function trainsBetween(from: string, to: string): Train[] {
  return Object.values(TRAIN_MAP).filter((t) => routeSlice(t, from, to));
}

export function stationName(code: string): string {
  const s = STATION_MAP[code];
  return s ? `${s.name} (${s.code})` : code;
}

export function stationShort(code: string): string {
  return STATION_MAP[code]?.name ?? code;
}

export interface Seat {
  no: number;
  type: SeatType;
  bay: number;
  side: boolean;
}

export interface Bay {
  index: number;
  label: string;
  seats: Seat[];
}

export interface CoachLayout {
  kind: "berth" | "seat";
  capacity: number;
  bays: Bay[];
  note: string;
}

export const SEAT_LABELS: Record<SeatType, string> = {
  LB: "Lower",
  MB: "Middle",
  UB: "Upper",
  SL: "Side Lower",
  SU: "Side Upper",
  W: "Window",
  M: "Middle",
  A: "Aisle",
};

const SEAT_ABBR: Record<SeatType, string> = {
  LB: "LB",
  MB: "MB",
  UB: "UB",
  SL: "SL",
  SU: "SU",
  W: "W",
  M: "M",
  A: "A",
};

export function seatAbbr(type: SeatType): string {
  return SEAT_ABBR[type];
}

function buildBays(patterns: SeatType[][], labeler: (i: number) => string): Bay[] {
  let n = 0;
  return patterns.map((pattern, i) => {
    const seats = pattern.map((type) => {
      n += 1;
      return { no: n, type, bay: i, side: type === "SL" || type === "SU" };
    });
    return { index: i, label: labeler(i), seats };
  });
}

const layoutCache = new Map<ClassCode, CoachLayout>();

export function coachLayout(classCode: ClassCode): CoachLayout {
  const cached = layoutCache.get(classCode);
  if (cached) return cached;
  let layout: CoachLayout;
  switch (classCode) {
    case "1A":
      layout = {
        kind: "berth",
        capacity: 24,
        note: "4 coupes (4 berths) + 4 cabins (2 berths)",
        bays: buildBays(
          [
            ["LB", "UB", "LB", "UB"],
            ["LB", "UB", "LB", "UB"],
            ["LB", "UB", "LB", "UB"],
            ["LB", "UB", "LB", "UB"],
            ["LB", "UB"],
            ["LB", "UB"],
            ["LB", "UB"],
            ["LB", "UB"],
          ],
          (i) => (i < 4 ? `Coupe ${String.fromCharCode(65 + i)}` : `Cabin ${String.fromCharCode(65 + i)}`),
        ),
      };
      break;
    case "2A": {
      const bays = buildBays(
        Array.from({ length: 8 }, () => ["LB", "UB", "LB", "UB", "SL", "SU"] as SeatType[]).concat([
          ["SL", "SU", "SL", "SU"],
        ]),
        (i) => (i < 8 ? `Bay ${i + 1}` : "Side Bay"),
      );
      layout = { kind: "berth", capacity: 52, note: "8 bays of 6 + 4 side berths", bays };
      break;
    }
    case "3A":
    case "3E":
    case "SL":
      layout = {
        kind: "berth",
        capacity: 72,
        note: "9 bays × 8 berths (LB/MB/UB + side lower/upper)",
        bays: buildBays(
          Array.from({ length: 9 }, () => ["LB", "MB", "UB", "LB", "MB", "UB", "SL", "SU"] as SeatType[]),
          (i) => `Bay ${i + 1}`,
        ),
      };
      break;
    case "CC":
      layout = {
        kind: "seat",
        capacity: 78,
        note: "13 rows of 3x2 reclining chairs",
        bays: buildBays(
          Array.from({ length: 13 }, () => ["W", "M", "A", "A", "M", "W"] as SeatType[]),
          (i) => `Row ${i + 1}`,
        ),
      };
      break;
    case "EC":
    case "EA":
      layout = {
        kind: "seat",
        capacity: 56,
        note: "14 rows of 2x2 extra-legroom chairs",
        bays: buildBays(
          Array.from({ length: 14 }, () => ["W", "A", "A", "W"] as SeatType[]),
          (i) => `Row ${i + 1}`,
        ),
      };
      break;
    case "2S":
      layout = {
        kind: "seat",
        capacity: 108,
        note: "18 rows of 3x3 bench seating",
        bays: buildBays(
          Array.from({ length: 18 }, () => ["W", "M", "A", "A", "M", "W"] as SeatType[]),
          (i) => `Row ${i + 1}`,
        ),
      };
      break;
    default:
      layout = { kind: "berth", capacity: 72, note: "", bays: [] };
  }
  layoutCache.set(classCode, layout);
  return layout;
}

export function seatsForClass(classCode: ClassCode): Seat[] {
  return coachLayout(classCode).bays.flatMap((b) => b.seats);
}

export function classCoaches(train: Train, classCode: ClassCode) {
  return train.composition
    .map((c, i) => ({ ...c, position: i + 1 }))
    .filter((c) => c.kind === "coach" && c.classCode === classCode);
}

export function classCapacity(train: Train, classCode: ClassCode): number {
  return classCoaches(train, classCode).length * CLASSES[classCode].capacity;
}

const PREF_MAP: Record<string, SeatType[]> = {
  Lower: ["LB"],
  Middle: ["MB"],
  Upper: ["UB"],
  "Side Lower": ["SL"],
  "Side Upper": ["SU"],
  "Window Side": ["W"],
};

export function preferredSeatTypes(pref: string): SeatType[] | null {
  return PREF_MAP[pref] ?? null;
}

export function availabilityLabel(available: number, rac: number, wl: number): string {
  if (available > 0) return `AVAILABLE-${String(available).padStart(4, "0")}`;
  if (rac < RAC_LIMIT) return `RAC ${rac + 1}/RAC ${RAC_LIMIT}`;
  return `GNWL${wl + 1}/WL${wl + 1}`;
}

export function availabilityTone(available: number, rac: number): "green" | "amber" | "red" {
  if (available > 0) return "green";
  if (rac < RAC_LIMIT) return "amber";
  return "red";
}

export function quotaAdjustedCapacity(base: number, quota: string): number {
  if (quota === "TATKAL") return Math.max(1, Math.floor(base * 0.3));
  if (quota === "PREMIUM TATKAL") return Math.max(1, Math.floor(base * 0.15));
  if (quota === "NORS STAFF DUTY PASS") return Math.max(2, Math.floor(base * 0.05));
  if (quota === "FOREIGN TOURIST") return Math.max(2, Math.floor(base * 0.08));
  return base;
}

export function coachPositionText(train: Pick<Train, "composition"> | null, coach: string | null): string {
  if (!coach || !train) return "—";
  const idx = train.composition.findIndex((c) => c.code === coach);
  if (idx < 0) return "—";
  const position = idx + 1;
  const suffix = position === 1 ? "st" : position === 2 ? "nd" : position === 3 ? "rd" : "th";
  return `Coach ${coach} is ${position}${suffix} from Locomotive`;
}

export function pnrDisplay(pnr: string): string {
  const digits = pnr.replace(/\D/g, "");
  return `${digits.slice(0, 3)}-${digits.slice(3)}`;
}

export function pnrDigits(value: string): string {
  return value.replace(/\D/g, "").slice(0, 10);
}
