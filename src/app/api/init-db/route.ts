import { NextResponse } from "next/server";
import { initDatabase } from "@/lib/db";

export async function GET() {
  try {
    await initDatabase();

    return NextResponse.json({
      ok: true,
      message: "Database tables are ready.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown database initialization error";

    return NextResponse.json(
      {
        ok: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
