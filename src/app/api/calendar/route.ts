import { NextResponse } from "next/server";
import { listPostsForMonth } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const month = searchParams.get("month"); // YYYY-MM

  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json({ error: "Month required in YYYY-MM format" }, { status: 400 });
  }

  const [yearStr, monthStr] = month.split("-");
  const year = parseInt(yearStr, 10);
  const monthNum = parseInt(monthStr, 10) - 1; // 0-indexed

  const startDate = new Date(year, monthNum, 1);
  const endDate = new Date(year, monthNum + 1, 1);

  const posts = await listPostsForMonth(startDate, endDate);
  return NextResponse.json(posts);
}
