import { CLASSES, TRAIN_MAP } from "@/config/norsConfig";
import type { Booking, ClassCode, Passenger, Quota } from "./types";
import { addBooking, allBookings, getBooking, loadStore, mutateBooking, occupancyFor, pnrExists } from "./store";
import { loadSettings } from "./settingsStore";
import {
  classCapacity,
  classCoaches,
  coachLayout,
  journeyMinutes,
  preferredSeatTypes,
  quotaAdjustedCapacity,
  RAC_LIMIT,
  routeSlice,
  seatsForClass,
  todayIST,
  trainRunsOn,
} from "./rail";

export interface PassengerInput {
  name: string;
  roblox: string;
  age: number;
  gender: "M" | "F" | "O";
  berthPreference: string;
  meal: string;
}

export interface SeatChoice {
  coach: string;
  seat: number;
}

export interface BookingInput {
  trainNo: string;
  classCode: ClassCode;
  date: string;
  from: string;
  to: string;
  boarding: string;
  quota: Quota;
  contact: string;
  passengers: PassengerInput[];
  options: {
    autoUpgrade: boolean;
    vikalp: boolean;
    lowerOnly: boolean;
    sameCoach: boolean;
    staffPassId: string | null;
  };
  selectedSeats?: SeatChoice[];
}

export class BookingError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function assignSeats(
  trainNo: string,
  classCode: ClassCode,
  date: string,
  count: number,
  preferences: string[],
  sameCoach: boolean,
  lowerOnly: boolean,
  selected: SeatChoice[],
  occupied: Map<string, unknown>,
): { coach: string; seat: number }[] | null {
  const train = TRAIN_MAP[trainNo];
  const coaches = classCoaches(train, classCode);
  const chosen: { coach: string; seat: number }[] = [];
  const used = new Set<string>();

  for (const sel of selected.slice(0, count)) {
    const coach = coaches.find((c) => c.code === sel.coach);
    const exists = coach && seatsForClass(classCode).some((s) => s.no === sel.seat);
    const key = `${sel.coach}|${sel.seat}`;
    if (exists && !occupied.has(key) && !used.has(key)) {
      chosen.push({ coach: sel.coach, seat: sel.seat });
      used.add(key);
    }
  }

  const need = count - chosen.length;
  if (need > 0) {
    if (sameCoach) {
      let best: { coach: string; seats: number[] } | null = null;
      for (const coach of coaches) {
        const free = coachLayout(classCode)
          .bays.flatMap((b) => b.seats)
          .filter((s) => !occupied.has(`${coach.code}|${s.no}`) && !used.has(`${coach.code}|${s.no}`))
          .filter((s) => (lowerOnly ? s.type === "LB" : true));
        if (free.length >= need) {
          best = { coach: coach.code, seats: free.slice(0, need).map((s) => s.no) };
          break;
        }
      }
      if (!best) return null;
      for (const seat of best.seats) {
        chosen.push({ coach: best.coach, seat });
        used.add(`${best.coach}|${seat}`);
      }
    } else {
      for (let i = 0; i < need; i += 1) {
        const pref = preferredSeatTypes(preferences[chosen.length] ?? "No Preference");
        let picked: { coach: string; seat: number } | null = null;
        for (const coach of coaches) {
          const seats = coachLayout(classCode).bays.flatMap((b) => b.seats);
          const free = seats.filter(
            (s) => !occupied.has(`${coach.code}|${s.no}`) && !used.has(`${coach.code}|${s.no}`),
          );
          const pool = lowerOnly ? free.filter((s) => s.type === "LB") : free;
          const match = pref ? pool.find((s) => pref.includes(s.type)) : undefined;
          if (match) {
            picked = { coach: coach.code, seat: match.no };
            break;
          }
        }
        if (!picked) {
          for (const coach of coaches) {
            const free = coachLayout(classCode)
              .bays.flatMap((b) => b.seats)
              .filter((s) => !occupied.has(`${coach.code}|${s.no}`) && !used.has(`${coach.code}|${s.no}`))
              .filter((s) => (lowerOnly ? s.type === "LB" : true));
            if (free.length) {
              picked = { coach: coach.code, seat: free[0].no };
              break;
            }
          }
        }
        if (!picked) break;
        chosen.push(picked);
        used.add(`${picked.coach}|${picked.seat}`);
      }
    }
  }
  return chosen;
}

function seatTypeOf(classCode: ClassCode, seatNo: number): string {
  const seat = seatsForClass(classCode).find((s) => s.no === seatNo);
  return seat ? seat.type : "—";
}

async function newPnr(): Promise<string> {
  for (let i = 0; i < 50; i += 1) {
    const pnr = String(2000000000 + Math.floor(Math.random() * 799999999));
    if (!(await pnrExists(pnr))) return pnr;
  }
  throw new BookingError("Unable to allocate a PNR right now. Please retry.", 503);
}

export async function createBooking(input: BookingInput): Promise<Booking> {
  const settings = await loadSettings();
  if (!settings.bookingsOpen) throw new BookingError(settings.closedMessage, 403);
  await loadStore();
  const train = TRAIN_MAP[input.trainNo];
  if (!train) throw new BookingError("Unknown train number.");
  if (!train.classes.includes(input.classCode)) throw new BookingError("This train does not carry that class.");
  if (!trainRunsOn(train, input.date)) throw new BookingError("This train does not run on the selected date.");
  if (input.date < todayIST()) throw new BookingError("Travel date is in the past.");
  const slice = routeSlice(train, input.from, input.to);
  if (!slice) throw new BookingError("Invalid journey: destination must come after origin on this train's route.");
  const boardingStop = slice.stops.find((s) => s.code === input.boarding);
  if (!boardingStop) throw new BookingError("Boarding station must be a halt between origin and destination.");
  if (!input.passengers.length) throw new BookingError("Add at least one passenger.");
  if (input.passengers.length > 6) throw new BookingError("A maximum of 6 passengers are allowed per PNR.");
  if (input.quota === "NORS STAFF DUTY PASS" && !input.options.staffPassId?.trim()) {
    throw new BookingError("Enter your NORS Discord role / Staff Pass ID for the Duty Pass quota.");
  }
  for (const p of input.passengers) {
    if (!p.name.trim() || !p.roblox.trim()) throw new BookingError("Every passenger needs a name and Roblox username.");
    if (!/^[A-Za-z0-9_]{3,20}$/.test(p.roblox.replace(/^@/, ""))) {
      throw new BookingError(`Roblox username "${p.roblox}" is not valid (3-20 letters, numbers or underscores).`);
    }
    if (!Number.isFinite(p.age) || p.age < 1 || p.age > 120) throw new BookingError("Passenger age must be between 1 and 120.");
  }

  let effectiveClass = input.classCode;
  let upgradedFrom: ClassCode | undefined;
  const occupancy = occupancyFor(train.number, input.date);
  const occupiedIn = (cls: ClassCode) => {
    const codes = new Set(classCoaches(train, cls).map((c) => c.code));
    return [...occupancy.keys()].filter((k) => codes.has(k.split("|")[0])).length;
  };

  let capacity = quotaAdjustedCapacity(classCapacity(train, effectiveClass), input.quota);
  let freeCount = capacity - occupiedIn(effectiveClass);

  if (input.options.autoUpgrade && (effectiveClass === "3A" || effectiveClass === "3E")) {
    const upCap = classCapacity(train, "2A");
    const upOccupied = occupiedIn("2A");
    if (upCap - upOccupied >= input.passengers.length) {
      upgradedFrom = effectiveClass;
      effectiveClass = "2A";
      capacity = upCap;
      freeCount = upCap - upOccupied;
    }
  }

  const preferences = input.passengers.map((p) => p.berthPreference);
  const seats = assignSeats(
    train.number,
    effectiveClass,
    input.date,
    input.passengers.length,
    preferences,
    input.options.sameCoach,
    input.options.lowerOnly,
    input.selectedSeats ?? [],
    occupancy,
  );

  if (input.options.sameCoach && !seats) {
    throw new BookingError("Book only if all berths are allotted in the same coach: no single coach has enough free berths.");
  }

  const { rac, wl } = countRacWl(train.number, input.date, effectiveClass);
  let racCursor = rac;
  let wlCursor = wl;
  let cnfIndex = 0;

  const passengers: Passenger[] = input.passengers.map((p, idx) => {
    const allocated = seats?.[idx];
    let status: string;
    let seat: number | null = null;
    let coach: string | null = null;
    let coachPosition: number | null = null;
    if (allocated && cnfIndex < freeCount) {
      status = "CNF";
      seat = allocated.seat;
      coach = allocated.coach;
      coachPosition = train.composition.findIndex((c) => c.code === allocated.coach) + 1;
      cnfIndex += 1;
    } else if (racCursor < RAC_LIMIT) {
      racCursor += 1;
      status = `RAC ${racCursor}`;
    } else {
      wlCursor += 1;
      status = `GNWL${wlCursor}/WL${wlCursor}`;
    }
    return {
      name: p.name.trim(),
      roblox: p.roblox.replace(/^@/, "").trim(),
      age: Math.round(p.age),
      gender: p.gender,
      berthPreference: p.berthPreference,
      meal: p.meal,
      seat,
      coach,
      coachPosition,
      status,
      currentStatus: status,
      tte: null,
    };
  });

  const pnr = await newPnr();
  const booking: Booking = {
    pnr,
    trainNo: train.number,
    trainName: train.name,
    date: input.date,
    classCode: effectiveClass,
    quota: input.quota,
    from: input.from,
    to: input.to,
    boarding: input.boarding,
    boardingPlatform: boardingStop.platform,
    boardingDep: boardingStop.dep ?? boardingStop.arr ?? "—",
    passengers,
    fare: 0,
    txnId: `NRP${String(Math.floor(Math.random() * 1e10)).padStart(10, "0")}`,
    createdAt: new Date().toISOString(),
    contact: input.contact.trim() || `${passengers[0].roblox}@nrp.virtual`,
    options: { ...input.options, staffPassId: input.options.staffPassId || null },
    status: "active",
    source: "user",
    approvalStatus: input.quota === "NORS STAFF DUTY PASS" ? "pending" : "approved",
  };
  if (upgradedFrom) booking.upgradedFrom = upgradedFrom;
  await addBooking(booking);
  return booking;
}

function countRacWl(trainNo: string, date: string, classCode: ClassCode) {
  let rac = 0;
  let wl = 0;
  for (const b of occupancyBookings(trainNo, date, classCode)) {
    for (const p of b.passengers) {
      if (p.currentStatus.startsWith("RAC")) rac += 1;
      else if (p.currentStatus.includes("WL")) wl += 1;
    }
  }
  return { rac, wl };
}

function occupancyBookings(trainNo: string, date: string, classCode: ClassCode): Booking[] {
  return allBookings().filter(
    (b) => b.trainNo === trainNo && b.date === date && b.classCode === classCode && b.status === "active",
  );
}

export async function cancelBooking(pnr: string): Promise<{ booking: Booking; promoted: number }> {
  const booking = await getBooking(pnr);
  if (!booking) throw new BookingError("PNR not found.", 404);
  if (booking.status === "cancelled") throw new BookingError("This ticket is already cancelled.");
  let promoted = 0;
  const train = TRAIN_MAP[booking.trainNo];
  const occupancy = occupancyFor(booking.trainNo, booking.date);
  const freedSeats = booking.passengers
    .filter((p) => p.seat !== null && p.coach)
    .map((p) => `${p.coach}|${p.seat}`);
  const freed = freedSeats.length;
  for (const key of freedSeats) occupancy.delete(key);

  await mutateBooking(booking.pnr, (b) => {
    b.status = "cancelled";
    b.cancelledAt = new Date().toISOString();
    for (const p of b.passengers) {
      p.currentStatus = "CAN";
      p.seat = null;
      p.coach = null;
      p.coachPosition = null;
    }
  });

  if (freed > 0) {
    const queue = allBookings()
      .filter(
        (b) =>
          b.status === "active" &&
          b.trainNo === booking.trainNo &&
          b.date === booking.date &&
          b.classCode === booking.classCode,
      )
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const racQueue = queue.flatMap((b) => b.passengers.filter((p) => p.currentStatus.startsWith("RAC")).map((p) => ({ b, p })));
    const wlQueue = queue.flatMap((b) => b.passengers.filter((p) => p.currentStatus.includes("WL")).map((p) => ({ b, p })));

    for (let i = 0; i < freed && i < racQueue.length; i += 1) {
      const { b, p } = racQueue[i];
      const seat = assignSeats(booking.trainNo, booking.classCode, booking.date, 1, [p.berthPreference], false, false, [], occupancy);
      if (!seat) break;
      await mutateBooking(b.pnr, (target) => {
        const passenger = target.passengers.find((x) => x.roblox === p.roblox && x.status === p.status);
        if (!passenger) return;
        passenger.status = "CNF";
        passenger.currentStatus = "CNF";
        passenger.seat = seat[0].seat;
        passenger.coach = seat[0].coach;
        passenger.coachPosition = train.composition.findIndex((c) => c.code === seat[0].coach) + 1;
        occupancy.set(`${seat[0].coach}|${seat[0].seat}`, {
          pnr: b.pnr,
          name: passenger.name,
          roblox: passenger.roblox,
          status: "CNF",
          coach: seat[0].coach,
          seat: seat[0].seat,
          tte: null,
        });
      });
      promoted += 1;
    }
    if (promoted > 0 && wlQueue.length) {
      const { b, p } = wlQueue[0];
      const position = 1;
      await mutateBooking(b.pnr, (target) => {
        const passenger = target.passengers.find((x) => x.roblox === p.roblox && x.status === p.status);
        if (passenger) {
          passenger.status = `RAC ${position}`;
          passenger.currentStatus = `RAC ${position}`;
        }
      });
    }
  }
  const updated = await getBooking(booking.pnr);
  return { booking: updated ?? booking, promoted };
}

export function pnrStatusSummary(booking: Booking): string {
  if (booking.status === "cancelled") return "CANCELLED";
  const statuses = booking.passengers.map((p) => p.currentStatus);
  if (statuses.every((s) => s === "CNF")) return "CONFIRMED";
  if (statuses.some((s) => s.startsWith("RAC"))) return "RAC";
  return "WAITLISTED";
}

export function fareBreakdown() {
  return {
    base: 0,
    superfast: 0,
    reservation: 0,
    gst: 0,
    convenience: 0,
    total: 0,
  };
}

export { CLASSES, journeyMinutes, seatTypeOf };
