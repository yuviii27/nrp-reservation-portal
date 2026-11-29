export type ClassCode = "1A" | "2A" | "3A" | "3E" | "SL" | "2S" | "CC" | "EC" | "EA";

export type SeatType = "LB" | "MB" | "UB" | "SL" | "SU" | "W" | "M" | "A";

export type StaffRole = "ADMIN" | "TTE" | "CLERK";

export type ChargeStatus = "due" | "waived" | "paid";

export interface StaffUser {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  passId: string;
  passwordHash: string;
  createdAt: string;
  active: boolean;
}

export interface Charge {
  id: string;
  pnr: string;
  roblox: string | null;
  amount: number;
  reason: string;
  issuedBy: string;
  issuedByName: string;
  issuedAt: string;
  status: ChargeStatus;
}

export type Quota =
  | "GENERAL"
  | "TATKAL"
  | "PREMIUM TATKAL"
  | "NORS STAFF DUTY PASS"
  | "FOREIGN TOURIST";

export interface Station {
  code: string;
  name: string;
  city: string;
  zone: string;
  platforms: string[];
  note: string;
}

export interface Stop {
  code: string;
  arr: string | null;
  dep: string | null;
  day: number;
  distance: number;
  platform: string;
  halt?: number;
}

export type CoachKind = "loco" | "eog" | "sldr" | "coach" | "pc" | "gs";

export interface CoachSpec {
  code: string;
  kind: CoachKind;
  classCode?: ClassCode;
  label: string;
}

export interface Train {
  number: string;
  name: string;
  pair: string;
  direction: "UP" | "DN";
  loco: string;
  rake: string;
  speed: number;
  runsOn: number[];
  stops: Stop[];
  composition: CoachSpec[];
  classes: ClassCode[];
  pantry: boolean;
  tagline: string;
}

export interface Passenger {
  name: string;
  roblox: string;
  age: number;
  gender: "M" | "F" | "O";
  berthPreference: string;
  meal: string;
  seat: number | null;
  coach: string | null;
  coachPosition: number | null;
  status: string;
  currentStatus: string;
  tte: "checked" | "ntu" | null;
  tteAt?: string | null;
}

export interface Booking {
  pnr: string;
  trainNo: string;
  trainName: string;
  date: string;
  classCode: ClassCode;
  upgradedFrom?: ClassCode;
  quota: Quota;
  from: string;
  to: string;
  boarding: string;
  boardingPlatform: string;
  boardingDep: string;
  passengers: Passenger[];
  fare: number;
  txnId: string;
  createdAt: string;
  contact: string;
  options: {
    autoUpgrade: boolean;
    vikalp: boolean;
    lowerOnly: boolean;
    sameCoach: boolean;
    staffPassId: string | null;
  };
  status: "active" | "cancelled";
  source?: "seed" | "user";
  cancelledAt?: string;
  approvalStatus?: "pending" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: string;
}
