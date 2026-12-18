import type { ClassCode, CoachSpec, Quota, Station, Train } from "@/lib/types";

/**
 * Single source of truth for the NORS / NRP reservation portal.
 * Swap LOGO_URL / HERO_BANNER_URL to re-skin the portal without touching components.
 */
export const BRAND = {
  studio: "Northern Studios",
  studioShort: "NORS",
  game: "Northern Railways of Punjab",
  gameShort: "NRP",
  portalName: "Centralised Reservation & e-Ticketing Portal",
  established: "21 September 2025",
  officialSite: "https://www.norsofficial.com/",
  LOGO_URL: "" as string,
  HERO_BANNER_URL: "" as string,
  DISCORD_INVITE_URL: "https://discord.gg/northernstudios",
  ROBLOX_GAME_URL: "https://www.roblox.com/games/",
  supportEmail: "reservations@norsofficial.com",
  disclaimer:
    "100% Free & Virtual Booking Portal for Northern Railways of Punjab (Roblox). All Fares ₹0.00. Independent Roblox project by Northern Studios (NORS)—not affiliated with IRCTC or Indian Railways.",
  leadership: [
    { name: "Simar", role: "Owner" },
    { name: "Raghav", role: "Co-Owner" },
    { name: "Manik", role: "CEO" },
  ],
  contributors: [
    { name: "Yuvii", role: "Developer" },
  ],
  stats: {
    stations: 3,
    rakes: 2,
    fare: "₹0.00",
  },
};

export const STATIONS: Station[] = [
  { code: "ASR", name: "Amritsar", city: "Amritsar", zone: "NR / FZR", platforms: ["1", "3"], note: "Main Yard & Foggy Platforms" },
  { code: "JNL", name: "Jandiala", city: "Jandiala", zone: "NR / FZR", platforms: ["1"], note: "Intermediate Halt" },
  { code: "BEAS", name: "Beas", city: "Beas", zone: "NR / FZR", platforms: ["2"], note: "Terminal & River Halt" },
];

export const STATION_MAP: Record<string, Station> = Object.fromEntries(STATIONS.map((s) => [s.code, s]));

export const CLASSES: Record<ClassCode, {
  code: ClassCode;
  label: string;
  short: string;
  kind: "berth" | "seat";
  capacity: number;
  blurb: string;
}> = {
  "1A": { code: "1A", label: "AC First Class", short: "1A", kind: "berth", capacity: 24, blurb: "Private coupes & cabins" },
  "2A": { code: "2A", label: "AC 2-Tier", short: "2A", kind: "berth", capacity: 52, blurb: "Curtained 2-tier bays" },
  "3A": { code: "3A", label: "AC 3-Tier", short: "3A", kind: "berth", capacity: 72, blurb: "Classic LHB 3-tier" },
  "3E": { code: "3E", label: "AC 3-Tier Economy", short: "3E", kind: "berth", capacity: 72, blurb: "Economy 3-tier, same LHB shell" },
  SL: { code: "SL", label: "Sleeper", short: "SL", kind: "berth", capacity: 72, blurb: "Non-AC sleeper" },
  "2S": { code: "2S", label: "Second Sitting", short: "2S", kind: "seat", capacity: 108, blurb: "Deen Dayalu unreserved-style seating" },
  CC: { code: "CC", label: "AC Chair Car", short: "CC", kind: "seat", capacity: 78, blurb: "3x2 reclining chairs" },
  EC: { code: "EC", label: "Executive Chair Car", short: "EC", kind: "seat", capacity: 56, blurb: "2x2 extra-legroom chairs" },
  EA: { code: "EA", label: "Anubhuti", short: "EA", kind: "seat", capacity: 56, blurb: "Anubhuti premium chair car" },
};

export const QUOTAS: Quota[] = [
  "GENERAL",
  "TATKAL",
  "PREMIUM TATKAL",
  "NORS STAFF DUTY PASS",
  "FOREIGN TOURIST",
];

export const BERTH_PREFERENCES = [
  "No Preference",
  "Lower",
  "Middle",
  "Upper",
  "Side Lower",
  "Side Upper",
  "Window Side",
];

export const MEALS = ["Veg Meal", "Non-Veg Meal", "Jain Meal", "Opt-Out (No Food)"];

export const FARE_BREAKDOWN = [
  { label: "Base Fare", value: "₹0.00" },
  { label: "Superfast Charge", value: "₹0.00" },
  { label: "Reservation Fee", value: "₹0.00" },
  { label: "GST (5%)", value: "₹0.00" },
  { label: "Convenience Fee", value: "₹0.00" },
];

const coach = (code: string, classCode: ClassCode, label?: string): CoachSpec => ({
  code,
  kind: "coach",
  classCode,
  label: label ?? `${classCode} Coach ${code}`,
});
const eog: CoachSpec = { code: "EOG", kind: "eog", label: "Generator Car" };
const loco = (label: string): CoachSpec => ({ code: "LOCO", kind: "loco", label });

const MAIL_COMP: CoachSpec[] = [
  loco("WAP-4"),
  { code: "SLRD", kind: "sldr", label: "Luggage & Generator" },
  { code: "GS", kind: "gs", label: "General Sitting (Unreserved)" },
  coach("D1", "2S"),
  coach("D2", "2S"),
  coach("S1", "SL"),
  coach("S2", "SL"),
  coach("S3", "SL"),
  coach("B1", "3A"),
  eog,
];

const SUPERFAST_COMP: CoachSpec[] = [
  loco("WAP-7"),
  eog,
  coach("A1", "2A"),
  coach("B1", "3A"),
  coach("B2", "3A"),
  ...["C1", "C2", "C3"].map((c) => coach(c, "CC")),
  { code: "PC", kind: "pc", label: "Pantry Car" },
  coach("S1", "SL"),
  coach("S2", "SL"),
  eog,
];

const TEST_COMP: CoachSpec[] = [
  loco("WAP-5"),
  { code: "SLRD", kind: "sldr", label: "Luggage & Generator" },
  coach("D1", "2S"),
  coach("D2", "2S"),
  coach("C1", "CC"),
  eog,
];

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export const TRAINS: Train[] = [
  {
    number: "11701",
    name: "Beas Mail Express",
    pair: "11702",
    direction: "UP",
    loco: "LDH WAP-4",
    rake: "LHB + Deen Dayalu Mixed Rake",
    speed: 100,
    runsOn: ALL_DAYS,
    classes: ["2S", "SL", "3A"],
    pantry: false,
    tagline: "Daily all-halt mail working Amritsar, Jandiala and Beas",
    stops: [
      { code: "ASR", arr: null, dep: "06:10", day: 0, distance: 0, platform: "1" },
      { code: "JNL", arr: "06:34", dep: "06:36", day: 0, distance: 18, platform: "1", halt: 2 },
      { code: "BEAS", arr: "07:00", dep: null, day: 0, distance: 43, platform: "2" },
    ],
    composition: MAIL_COMP,
  },
  {
    number: "11702",
    name: "Beas Mail Express (Return)",
    pair: "11701",
    direction: "DN",
    loco: "LDH WAP-4",
    rake: "LHB + Deen Dayalu Mixed Rake",
    speed: 100,
    runsOn: ALL_DAYS,
    classes: ["2S", "SL", "3A"],
    pantry: false,
    tagline: "Evening return mail from Beas to Amritsar via Jandiala",
    stops: [
      { code: "BEAS", arr: null, dep: "17:30", day: 0, distance: 0, platform: "2" },
      { code: "JNL", arr: "17:54", dep: "17:56", day: 0, distance: 25, platform: "1", halt: 2 },
      { code: "ASR", arr: "18:20", dep: null, day: 0, distance: 43, platform: "3" },
    ],
    composition: MAIL_COMP,
  },
  {
    number: "21701",
    name: "Superfast Express",
    pair: "21702",
    direction: "UP",
    loco: "GZB WAP-7",
    rake: "LHB Superfast Rake",
    speed: 110,
    runsOn: ALL_DAYS,
    classes: ["2A", "3A", "CC", "SL"],
    pantry: true,
    tagline: "Fast Amritsar–Beas service with a single Jandiala halt",
    stops: [
      { code: "ASR", arr: null, dep: "15:10", day: 0, distance: 0, platform: "1" },
      { code: "JNL", arr: "15:32", dep: "15:34", day: 0, distance: 18, platform: "1", halt: 2 },
      { code: "BEAS", arr: "15:58", dep: null, day: 0, distance: 43, platform: "2" },
    ],
    composition: SUPERFAST_COMP,
  },
  {
    number: "21702",
    name: "Superfast Express (Return)",
    pair: "21701",
    direction: "DN",
    loco: "GZB WAP-7",
    rake: "LHB Superfast Rake",
    speed: 110,
    runsOn: ALL_DAYS,
    classes: ["2A", "3A", "CC", "SL"],
    pantry: true,
    tagline: "Morning return superfast from Beas to Amritsar via Jandiala",
    stops: [
      { code: "BEAS", arr: null, dep: "08:00", day: 0, distance: 0, platform: "2" },
      { code: "JNL", arr: "08:24", dep: "08:26", day: 0, distance: 25, platform: "1", halt: 2 },
      { code: "ASR", arr: "08:50", dep: null, day: 0, distance: 43, platform: "3" },
    ],
    composition: SUPERFAST_COMP,
  },
  {
    number: "01701",
    name: "Sunday Test Run",
    pair: "11702",
    direction: "UP",
    loco: "WAP-5",
    rake: "Proving Rake · 2S + CC",
    speed: 100,
    runsOn: [0],
    classes: ["2S", "CC"],
    pantry: false,
    tagline: "Weekly 4:00 PM proving run from Amritsar to Beas",
    stops: [
      { code: "ASR", arr: null, dep: "16:00", day: 0, distance: 0, platform: "1" },
      { code: "JNL", arr: "16:24", dep: "16:26", day: 0, distance: 18, platform: "1", halt: 2 },
      { code: "BEAS", arr: "16:50", dep: null, day: 0, distance: 43, platform: "2" },
    ],
    composition: TEST_COMP,
  },
];

export const TRAIN_MAP: Record<string, Train> = Object.fromEntries(TRAINS.map((t) => [t.number, t]));

export const APP_NAME = "NRP Reservation Portal";

// Bump whenever the base roster or timetable changes; saved admin overrides
// from an older base are ignored so a new timetable is not shadowed.
export const TIMETABLE_VERSION = 2;
