import { createJsonStorage, mutateJson } from "./jsonStorage";

export interface BookingSettings {
  bookingsOpen: boolean;
  closedMessage: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

const storage = createJsonStorage("settings.json");

export const DEFAULT_CLOSED_MESSAGE =
  "Bookings are temporarily closed while NORS staff update the reservation chart. Please check back shortly.";

function parseSettings(text: string | null): BookingSettings {
  if (!text) {
    return { bookingsOpen: true, closedMessage: DEFAULT_CLOSED_MESSAGE, updatedAt: null, updatedBy: null };
  }
  try {
    const parsed = JSON.parse(text) as Partial<BookingSettings>;
    return {
      bookingsOpen: parsed.bookingsOpen !== false,
      closedMessage: typeof parsed.closedMessage === "string" && parsed.closedMessage.trim() ? parsed.closedMessage : DEFAULT_CLOSED_MESSAGE,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
      updatedBy: typeof parsed.updatedBy === "string" ? parsed.updatedBy : null,
    };
  } catch {
    return { bookingsOpen: true, closedMessage: DEFAULT_CLOSED_MESSAGE, updatedAt: null, updatedBy: null };
  }
}

export async function loadSettings(): Promise<BookingSettings> {
  try {
    const snapshot = await storage.read();
    return parseSettings(snapshot.text);
  } catch (error) {
    console.error("settings read failed", error);
    return parseSettings(null);
  }
}

export async function saveSettings(
  patch: { bookingsOpen?: boolean; closedMessage?: string },
  actor: string,
): Promise<BookingSettings> {
  const { data } = await mutateJson(storage, parseSettings, (current) => {
    if (typeof patch.bookingsOpen === "boolean") current.bookingsOpen = patch.bookingsOpen;
    if (typeof patch.closedMessage === "string" && patch.closedMessage.trim()) {
      current.closedMessage = patch.closedMessage.trim().slice(0, 300);
    }
    current.updatedAt = new Date().toISOString();
    current.updatedBy = actor;
    return current;
  });
  return data;
}
