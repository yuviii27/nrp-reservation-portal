import { NextRequest, NextResponse } from "next/server";
import { TRAIN_MAP, TRAINS } from "@/config/norsConfig";
import { getStaffSession } from "@/lib/staffAuth";
import {
  isCustomTrain,
  loadTrainConfig,
  resetTrainConfig,
  saveTrainConfig,
  TrainConfigError,
} from "@/lib/trainStore";

export const dynamic = "force-dynamic";

async function admin() {
  const session = await getStaffSession();
  if (!session) return { error: NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 }) };
  if (session.role !== "ADMIN") {
    return { error: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  }
  return { session };
}

export async function GET() {
  const auth = await admin();
  if ("error" in auth) return auth.error;
  const config = await loadTrainConfig(true);
  return NextResponse.json({
    trains: TRAINS.map((train) => ({ ...train, isCustom: isCustomTrain(config, train.number) })),
    updatedAt: config.updatedAt,
    updatedBy: config.updatedBy,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await admin();
  if ("error" in auth) return auth.error;
  const body = await req.json().catch(() => null);
  try {
    const config = await saveTrainConfig(body, auth.session.name);
    const train = TRAIN_MAP[(body as { number?: string })?.number ?? ""];
    return NextResponse.json({ ok: true, train, isCustom: Boolean(train && isCustomTrain(config, train.number)) });
  } catch (error) {
    const status = error instanceof TrainConfigError ? error.status : 400;
    return NextResponse.json({ error: (error as Error).message }, { status });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await admin();
  if ("error" in auth) return auth.error;
  const body = await req.json().catch(() => null);
  const number = typeof body?.number === "string" ? body.number.trim() : "";
  try {
    await resetTrainConfig(number, auth.session.name);
    return NextResponse.json({ ok: true, train: TRAIN_MAP[number] });
  } catch (error) {
    const status = error instanceof TrainConfigError ? error.status : 400;
    return NextResponse.json({ error: (error as Error).message }, { status });
  }
}
