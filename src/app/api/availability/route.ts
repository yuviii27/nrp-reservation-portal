import { NextRequest, NextResponse } from "next/server";
import { TRAIN_MAP } from "@/config/norsConfig";
import { availabilityRange, classAvailability , loadStore } from "@/lib/store";
import { todayIST } from "@/lib/rail";
import type { ClassCode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await loadStore();
  const sp = req.nextUrl.searchParams;
  const trainNo = sp.get("trainNo") ?? "";
  const classCode = (sp.get("class") ?? "") as ClassCode;
  const date = sp.get("date") || todayIST();
  const quota = sp.get("quota") ?? "GENERAL";
  const days = Math.min(6, Math.max(1, Number(sp.get("days") ?? 6)));
  const train = TRAIN_MAP[trainNo];
  if (!train) return NextResponse.json({ error: "Unknown train." }, { status: 404 });
  if (!train.classes.includes(classCode)) return NextResponse.json({ error: "Class not carried by this train." }, { status: 400 });
  return NextResponse.json({
    trainNo,
    classCode,
    date,
    quota,
    current: classAvailability(trainNo, classCode, date, quota),
    range: availabilityRange(trainNo, classCode, date, days, quota),
  });
}
