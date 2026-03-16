import { NextResponse } from "next/server";
import { listSettings, upsertSetting } from "@/lib/db";

export async function GET() {
  const settings = await listSettings();
  const map: Record<string, string> = {};
  for (const s of settings) {
    map[s.key] = s.value;
  }
  return NextResponse.json(map);
}

export async function PUT(req: Request) {
  const body: Record<string, string> = await req.json();

  for (const [key, value] of Object.entries(body)) {
    await upsertSetting(key, value);
  }

  return NextResponse.json({ ok: true });
}
