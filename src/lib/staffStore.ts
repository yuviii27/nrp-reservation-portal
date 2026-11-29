import { randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "./passwords";
import { createJsonStorage, mutateJson } from "./jsonStorage";
import { allBookings, loadStore } from "./store";
import type { Charge, ChargeStatus, StaffRole, StaffUser } from "./types";

interface StaffData {
  version: number;
  users: StaffUser[];
  charges: Charge[];
}

const storage = createJsonStorage("staff.json");

const globalStaff = globalThis as typeof globalThis & {
  __nrpStaff?: StaffData;
  __nrpStaffVersion?: string | null;
};
let cache: StaffData | null = null;

function emptyStaff(): StaffData {
  return { version: 1, users: [], charges: [] };
}

function parseStaff(text: string | null): StaffData {
  if (!text) return emptyStaff();
  try {
    const parsed = JSON.parse(text) as Partial<StaffData>;
    return {
      version: parsed.version ?? 1,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      charges: Array.isArray(parsed.charges) ? parsed.charges : [],
    };
  } catch {
    return emptyStaff();
  }
}

function rememberStaff(data: StaffData, version: string | null) {
  cache = data;
  globalStaff.__nrpStaff = data;
  globalStaff.__nrpStaffVersion = version;
}

const DEMO_ACCOUNTS: Array<{ username: string; name: string; role: StaffRole; passId: string; password: string }> = [
  {
    username: "simar",
    name: "Simar Sandhu",
    role: "ADMIN",
    passId: "NORS-ADM-001",
    password: process.env.NRP_STAFF_ADMIN_PASSWORD || "nors123@",
  },
  {
    username: "tte1",
    name: "Harpreet Singh",
    role: "TTE",
    passId: "NRP-TTE-2207",
    password: process.env.NRP_STAFF_TTE_PASSWORD || "norsstaff12@",
  },
  {
    username: "clerk1",
    name: "Gurleen Kaur",
    role: "CLERK",
    passId: "NRP-CLERK-014",
    password: process.env.NRP_STAFF_CLERK_PASSWORD || "norsstaff12@",
  },
];

function seedData(): StaffData {
  return {
    version: 1,
    users: DEMO_ACCOUNTS.map((account) => ({
      id: randomUUID(),
      username: account.username,
      name: account.name,
      role: account.role,
      passId: account.passId,
      passwordHash: hashPassword(account.password),
      createdAt: new Date().toISOString(),
      active: true,
    })),
    charges: [],
  };
}

export async function loadStaff(): Promise<StaffData> {
  let snapshot;
  try {
    snapshot = await storage.read();
  } catch (error) {
    console.error("staff store read failed", error);
    if (cache) return cache;
    if (globalStaff.__nrpStaff) {
      cache = globalStaff.__nrpStaff;
      return cache;
    }
    snapshot = { text: null, version: null };
  }
  if (cache && snapshot.version && globalStaff.__nrpStaffVersion === snapshot.version) return cache;
  if (globalStaff.__nrpStaff && snapshot.version && globalStaff.__nrpStaffVersion === snapshot.version) {
    cache = globalStaff.__nrpStaff;
    return cache;
  }
  cache = parseStaff(snapshot.text);
  globalStaff.__nrpStaff = cache;
  globalStaff.__nrpStaffVersion = snapshot.version;
  if (!cache.users.length) {
    cache.users = seedData().users;
  } else {
    const envPasswords = [
      { username: "simar", password: process.env.NRP_STAFF_ADMIN_PASSWORD },
      { username: "tte1", password: process.env.NRP_STAFF_TTE_PASSWORD },
      { username: "clerk1", password: process.env.NRP_STAFF_CLERK_PASSWORD },
    ].filter((entry): entry is { username: string; password: string } => Boolean(entry.password));

    for (const entry of envPasswords) {
      const user = cache.users.find((candidate) => candidate.username === entry.username);
      if (user && !verifyPassword(entry.password, user.passwordHash)) {
        user.passwordHash = hashPassword(entry.password);
      }
    }
  }
  return cache;
}

export type PublicStaff = Omit<StaffUser, "passwordHash">;

export function publicStaff(user: StaffUser): PublicStaff {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}

export async function findStaffById(id: string): Promise<StaffUser | undefined> {
  const data = await loadStaff();
  return data.users.find((u) => u.id === id);
}

export async function findStaffByUsername(username: string): Promise<StaffUser | undefined> {
  const data = await loadStaff();
  return data.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
}

export async function listStaff(): Promise<StaffUser[]> {
  const data = await loadStaff();
  return [...data.users].sort((a, b) => a.name.localeCompare(b.name));
}

export async function createStaffUser(input: {
  username: string;
  name: string;
  role: StaffRole;
  passId: string;
  password: string;
}): Promise<StaffUser> {
  const username = input.username.trim().toLowerCase();
  const user: StaffUser = {
    id: randomUUID(),
    username,
    name: input.name.trim(),
    role: input.role,
    passId: input.passId.trim(),
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString(),
    active: true,
  };
  const { data, version } = await mutateJson(storage, parseStaff, (current) => {
    if (!current.users.length) current.users = seedData().users;
    if (current.users.some((u) => u.username.toLowerCase() === username)) {
      throw new Error("That staff username already exists.");
    }
    current.users.push(user);
    return current;
  });
  rememberStaff(data, version);
  return user;
}

export async function updateStaffUser(
  id: string,
  patch: { active?: boolean; role?: StaffRole; name?: string; passId?: string; password?: string },
): Promise<StaffUser | undefined> {
  const { data, version } = await mutateJson(storage, parseStaff, (current) => {
    if (!current.users.length) current.users = seedData().users;
    const user = current.users.find((u) => u.id === id);
    if (!user) return current;
    if (typeof patch.active === "boolean") user.active = patch.active;
    if (patch.role) user.role = patch.role;
    if (patch.name?.trim()) user.name = patch.name.trim();
    if (patch.passId?.trim()) user.passId = patch.passId.trim();
    if (patch.password) user.passwordHash = hashPassword(patch.password);
    return current;
  });
  rememberStaff(data, version);
  return data.users.find((u) => u.id === id);
}

export async function addCharge(input: {
  pnr: string;
  roblox: string | null;
  amount: number;
  reason: string;
  issuedBy: string;
  issuedByName: string;
}): Promise<Charge> {
  const charge: Charge = {
    id: `CHG-${String(Math.floor(Math.random() * 90000) + 10000)}`,
    pnr: input.pnr,
    roblox: input.roblox,
    amount: Math.max(0, Math.round(input.amount)),
    reason: input.reason.trim(),
    issuedBy: input.issuedBy,
    issuedByName: input.issuedByName,
    issuedAt: new Date().toISOString(),
    status: "due",
  };
  const { data, version } = await mutateJson(storage, parseStaff, (current) => {
    if (!current.users.length) current.users = seedData().users;
    if (!current.charges.some((c) => c.id === charge.id)) current.charges.unshift(charge);
    return current;
  });
  rememberStaff(data, version);
  return charge;
}

export async function listCharges(query = "", status = "all"): Promise<Charge[]> {
  const data = await loadStaff();
  const q = query.trim().toLowerCase();
  return data.charges.filter((c) => {
    if (status !== "all" && c.status !== status) return false;
    if (!q) return true;
    return c.pnr.includes(q.replace(/\D/g, "")) || (c.roblox ?? "").toLowerCase().includes(q) || c.reason.toLowerCase().includes(q);
  });
}

export async function updateCharge(id: string, status: ChargeStatus): Promise<Charge | undefined> {
  const { data, version } = await mutateJson(storage, parseStaff, (current) => {
    if (!current.users.length) current.users = seedData().users;
    const charge = current.charges.find((c) => c.id === id);
    if (charge) charge.status = status;
    return current;
  });
  rememberStaff(data, version);
  return data.charges.find((c) => c.id === id);
}

export async function chargesForPnr(pnr: string): Promise<Charge[]> {
  const data = await loadStaff();
  return data.charges.filter((c) => c.pnr === pnr.replace(/\D/g, ""));
}

export async function staffOverview() {
  await loadStore();
  const bookings = allBookings().filter((b) => b.status === "active");
  const pendingPass = bookings.filter(
    (b) => b.quota === "NORS STAFF DUTY PASS" && b.approvalStatus === "pending",
  );
  const waitlisted = bookings.filter((b) =>
    b.passengers.some((p) => p.currentStatus.startsWith("RAC") || p.currentStatus.includes("WL")),
  );
  const charges = (await loadStaff()).charges;
  return {
    staff: (await listStaff()).length,
    pendingPass: pendingPass.length,
    waitlisted: waitlisted.length,
    chargesDue: charges.filter((c) => c.status === "due").length,
    chargesValue: charges.filter((c) => c.status === "due").reduce((n, c) => n + c.amount, 0),
    bookings: bookings.length,
    passengers: bookings.reduce((n, b) => n + b.passengers.length, 0),
    pendingSamples: pendingPass.slice(0, 20).map((b) => ({
      pnr: b.pnr,
      trainNo: b.trainNo,
      trainName: b.trainName,
      date: b.date,
      classCode: b.classCode,
      passengers: b.passengers.map((p) => ({ name: p.name, roblox: p.roblox, status: p.currentStatus })),
    })),
  };
}
