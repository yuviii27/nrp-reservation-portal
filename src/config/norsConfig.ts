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
    stations: 8,
    rakes: 4,
    fare: "₹0.00",
  },
};

export const STATIONS: Station[] = [
  { code: "ASR", name: "Amritsar Junction", city: "Amritsar", zone: "NR / FZR", platforms: ["1", "3", "4"], note: "Main Yard & Foggy Platforms" },
  { code: "BEAS", name: "Beas Junction", city: "Beas", zone: "NR / FZR", platforms: ["2"], note: "Intermediate Halt" },
  { code: "JUC", name: "Jalandhar City Junction", city: "Jalandhar", zone: "NR / FZR", platforms: ["1", "2"], note: "Major Junction" },
  { code: "PGW", name: "Phagwara Junction", city: "Phagwara", zone: "NR / FZR", platforms: ["2"], note: "Intermediate Halt" },
  { code: "PHR", name: "Phillaur Junction", city: "Phillaur", zone: "NR / FZR", platforms: ["1"], note: "Intermediate Crossing" },
  { code: "LDH", name: "Ludhiana Junction", city: "Ludhiana", zone: "NR / FZR", platforms: ["3", "4"], note: "Major Commercial Hub" },
  { code: "SIR", name: "Sirhind Junction", city: "Sirhind", zone: "NR / FZR", platforms: ["2"], note: "Intermediate Halt" },
  { code: "UMB", name: "Ambala Cantt Junction", city: "Ambala", zone: "NR / UMB", platforms: ["1", "4"], note: "Division Boundary Terminal" },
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

const DURONTO_COMP: CoachSpec[] = [
  loco("WAP-7"),
  eog,
  coach("H1", "1A", "First AC Coupe"),
  coach("A1", "2A"),
  coach("A2", "2A"),
  coach("B1", "3A"),
  coach("B2", "3A"),
  coach("B3", "3E"),
  coach("B4", "3E"),
  { code: "PC", kind: "pc", label: "Pantry Car" },
  coach("S1", "SL"),
  coach("S2", "SL"),
  coach("S3", "SL"),
  eog,
];

const HUMSAFAR_COMP: CoachSpec[] = [
  loco("WAP-7"),
  eog,
  ...["B1", "B2", "B3", "B4", "B5", "B6"].map((c) => coach(c, "3A")),
  { code: "PC", kind: "pc", label: "Pantry Car" },
  coach("S1", "SL"),
  coach("S2", "SL"),
  eog,
];

const WHEATFIELD_COMP: CoachSpec[] = [
  loco("WAP-4"),
  { code: "SLRD", kind: "sldr", label: "Luggage & Generator" },
  { code: "GS", kind: "gs", label: "General Sitting (Unreserved)" },
  coach("D1", "2S"),
  coach("D2", "2S"),
  coach("S1", "SL"),
  coach("S2", "SL"),
  coach("S3", "SL"),
  coach("B1", "3A"),
  coach("B2", "3A"),
  coach("A1", "2A"),
  eog,
];

const SHATABDI_COMP: CoachSpec[] = [
  loco("WAP-7"),
  eog,
  coach("EA1", "EA", "Anubhuti Chair Car"),
  coach("E1", "EC", "Executive Chair Car"),
  ...["C1", "C2", "C3", "C4", "C5"].map((c) => coach(c, "CC")),
  eog,
];

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export const TRAINS: Train[] = [
  {
    number: "12266",
    name: "NRP Amritsar Duronto Express",
    pair: "12265",
    direction: "UP",
    loco: "GZB WAP-7",
    rake: "LHB Duronto Hybrid Rake",
    speed: 110,
    runsOn: ALL_DAYS,
    classes: ["1A", "2A", "3A", "3E", "SL"],
    pantry: true,
    tagline: "Non-stop commercial halts, fog-defying WAP-7 haulage",
    stops: [
      { code: "ASR", arr: null, dep: "07:10", day: 0, distance: 0, platform: "1" },
      { code: "JUC", arr: "08:35", dep: "08:45", day: 0, distance: 78, platform: "2", halt: 10 },
      { code: "LDH", arr: "10:05", dep: "10:15", day: 0, distance: 155, platform: "3", halt: 10 },
      { code: "UMB", arr: "12:15", dep: null, day: 0, distance: 230, platform: "1" },
    ],
    composition: DURONTO_COMP,
  },
  {
    number: "12265",
    name: "NRP Amritsar Duronto Express",
    pair: "12266",
    direction: "DN",
    loco: "GZB WAP-7",
    rake: "LHB Duronto Hybrid Rake",
    speed: 110,
    runsOn: ALL_DAYS,
    classes: ["1A", "2A", "3A", "3E", "SL"],
    pantry: true,
    tagline: "Non-stop commercial halts, fog-defying WAP-7 haulage",
    stops: [
      { code: "UMB", arr: null, dep: "16:10", day: 0, distance: 0, platform: "4" },
      { code: "LDH", arr: "17:55", dep: "18:05", day: 0, distance: 75, platform: "3", halt: 10 },
      { code: "JUC", arr: "19:25", dep: "19:35", day: 0, distance: 152, platform: "1", halt: 10 },
      { code: "ASR", arr: "21:00", dep: null, day: 0, distance: 230, platform: "3" },
    ],
    composition: DURONTO_COMP,
  },
  {
    number: "22318",
    name: "Punjab Humsafar Superfast Express",
    pair: "22317",
    direction: "UP",
    loco: "TKD WAP-7 (HOG)",
    rake: "Full LHB 3AC Humsafar Rake",
    speed: 110,
    runsOn: [0, 1, 3, 5],
    classes: ["3A", "SL"],
    pantry: true,
    tagline: "Humsafar rake with head-on generation, runs Sun/Mon/Wed/Fri",
    stops: [
      { code: "ASR", arr: null, dep: "06:20", day: 0, distance: 0, platform: "1" },
      { code: "BEAS", arr: "06:52", dep: "06:54", day: 0, distance: 43, platform: "2", halt: 2 },
      { code: "JUC", arr: "07:40", dep: "07:50", day: 0, distance: 78, platform: "2", halt: 10 },
      { code: "LDH", arr: "09:10", dep: "09:20", day: 0, distance: 155, platform: "3", halt: 10 },
      { code: "SIR", arr: "10:20", dep: "10:22", day: 0, distance: 195, platform: "2", halt: 2 },
      { code: "UMB", arr: "11:25", dep: null, day: 0, distance: 230, platform: "1" },
    ],
    composition: HUMSAFAR_COMP,
  },
  {
    number: "22317",
    name: "Punjab Humsafar Superfast Express",
    pair: "22318",
    direction: "DN",
    loco: "TKD WAP-7 (HOG)",
    rake: "Full LHB 3AC Humsafar Rake",
    speed: 110,
    runsOn: [0, 1, 3, 5],
    classes: ["3A", "SL"],
    pantry: true,
    tagline: "Humsafar rake with head-on generation, runs Sun/Mon/Wed/Fri",
    stops: [
      { code: "UMB", arr: null, dep: "15:30", day: 0, distance: 0, platform: "4" },
      { code: "SIR", arr: "16:28", dep: "16:30", day: 0, distance: 35, platform: "2", halt: 2 },
      { code: "LDH", arr: "17:30", dep: "17:40", day: 0, distance: 75, platform: "3", halt: 10 },
      { code: "JUC", arr: "19:00", dep: "19:10", day: 0, distance: 152, platform: "1", halt: 10 },
      { code: "BEAS", arr: "19:56", dep: "19:58", day: 0, distance: 187, platform: "2", halt: 2 },
      { code: "ASR", arr: "20:40", dep: null, day: 0, distance: 230, platform: "3" },
    ],
    composition: HUMSAFAR_COMP,
  },
  {
    number: "14648",
    name: "Golden Wheatfield Express",
    pair: "14647",
    direction: "UP",
    loco: "LDH WAP-4",
    rake: "LHB + Deen Dayalu Mixed Rake",
    speed: 100,
    runsOn: ALL_DAYS,
    classes: ["2A", "3A", "SL", "2S"],
    pantry: false,
    tagline: "Deen Dayalu rake working every halt through the wheat belt",
    stops: [
      { code: "ASR", arr: null, dep: "05:40", day: 0, distance: 0, platform: "1" },
      { code: "BEAS", arr: "06:14", dep: "06:16", day: 0, distance: 43, platform: "2", halt: 2 },
      { code: "JUC", arr: "07:05", dep: "07:15", day: 0, distance: 78, platform: "1", halt: 10 },
      { code: "PGW", arr: "07:45", dep: "07:47", day: 0, distance: 110, platform: "2", halt: 2 },
      { code: "PHR", arr: "08:15", dep: "08:17", day: 0, distance: 137, platform: "1", halt: 2 },
      { code: "LDH", arr: "08:50", dep: "09:00", day: 0, distance: 155, platform: "3", halt: 10 },
      { code: "SIR", arr: "10:05", dep: "10:07", day: 0, distance: 195, platform: "2", halt: 2 },
      { code: "UMB", arr: "11:10", dep: null, day: 0, distance: 230, platform: "1" },
    ],
    composition: WHEATFIELD_COMP,
  },
  {
    number: "14647",
    name: "Golden Wheatfield Express",
    pair: "14648",
    direction: "DN",
    loco: "LDH WAP-4",
    rake: "LHB + Deen Dayalu Mixed Rake",
    speed: 100,
    runsOn: ALL_DAYS,
    classes: ["2A", "3A", "SL", "2S"],
    pantry: false,
    tagline: "Deen Dayalu rake working every halt through the wheat belt",
    stops: [
      { code: "UMB", arr: null, dep: "14:20", day: 0, distance: 0, platform: "4" },
      { code: "SIR", arr: "15:20", dep: "15:22", day: 0, distance: 35, platform: "2", halt: 2 },
      { code: "LDH", arr: "16:30", dep: "16:40", day: 0, distance: 75, platform: "3", halt: 10 },
      { code: "PHR", arr: "17:12", dep: "17:14", day: 0, distance: 93, platform: "1", halt: 2 },
      { code: "PGW", arr: "17:42", dep: "17:44", day: 0, distance: 120, platform: "2", halt: 2 },
      { code: "JUC", arr: "18:15", dep: "18:25", day: 0, distance: 152, platform: "1", halt: 10 },
      { code: "BEAS", arr: "19:12", dep: "19:14", day: 0, distance: 187, platform: "2", halt: 2 },
      { code: "ASR", arr: "19:50", dep: null, day: 0, distance: 230, platform: "3" },
    ],
    composition: WHEATFIELD_COMP,
  },
  {
    number: "12014",
    name: "Amritsar Swarna Shatabdi Express",
    pair: "12013",
    direction: "UP",
    loco: "GZB WAP-7",
    rake: "LHB Shatabdi Rake",
    speed: 130,
    runsOn: [1, 2, 3, 4, 5, 6],
    classes: ["EA", "EC", "CC"],
    pantry: true,
    tagline: "Daybreak Shatabdi, 130 km/h cleared, meals included",
    stops: [
      { code: "ASR", arr: null, dep: "05:10", day: 0, distance: 0, platform: "1" },
      { code: "BEAS", arr: "05:42", dep: "05:44", day: 0, distance: 43, platform: "2", halt: 2 },
      { code: "JUC", arr: "06:28", dep: "06:32", day: 0, distance: 78, platform: "2", halt: 4 },
      { code: "PGW", arr: "07:02", dep: "07:04", day: 0, distance: 110, platform: "2", halt: 2 },
      { code: "LDH", arr: "07:40", dep: "07:44", day: 0, distance: 155, platform: "3", halt: 4 },
      { code: "UMB", arr: "08:55", dep: null, day: 0, distance: 230, platform: "1" },
    ],
    composition: SHATABDI_COMP,
  },
  {
    number: "12013",
    name: "Amritsar Swarna Shatabdi Express",
    pair: "12014",
    direction: "DN",
    loco: "GZB WAP-7",
    rake: "LHB Shatabdi Rake",
    speed: 130,
    runsOn: [1, 2, 3, 4, 5, 6],
    classes: ["EA", "EC", "CC"],
    pantry: true,
    tagline: "Daybreak Shatabdi, 130 km/h cleared, meals included",
    stops: [
      { code: "UMB", arr: null, dep: "17:20", day: 0, distance: 0, platform: "4" },
      { code: "LDH", arr: "18:32", dep: "18:36", day: 0, distance: 75, platform: "3", halt: 4 },
      { code: "PGW", arr: "19:12", dep: "19:14", day: 0, distance: 120, platform: "2", halt: 2 },
      { code: "JUC", arr: "19:44", dep: "19:48", day: 0, distance: 152, platform: "1", halt: 4 },
      { code: "BEAS", arr: "20:32", dep: "20:34", day: 0, distance: 187, platform: "2", halt: 2 },
      { code: "ASR", arr: "21:10", dep: null, day: 0, distance: 230, platform: "3" },
    ],
    composition: SHATABDI_COMP,
  },
];

export const TRAIN_MAP: Record<string, Train> = Object.fromEntries(TRAINS.map((t) => [t.number, t]));

export const APP_NAME = "NRP Reservation Portal";
