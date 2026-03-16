import { NextResponse } from "next/server";
import { getSetting, upsertSetting } from "@/lib/db";

export async function GET() {
  const setting = await getSetting("onboarding_completed");

  return NextResponse.json({
    completed: setting?.value === "true",
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  const { completed } = body as { completed: boolean };

  await upsertSetting("onboarding_completed", completed ? "true" : "false");

  return NextResponse.json({ ok: true, completed });
}
