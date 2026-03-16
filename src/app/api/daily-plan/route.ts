import { NextResponse } from "next/server";
import {
  countPosts,
  countPostsSince,
  countProducts,
  listActiveProductsForDailyPlan,
  listPostsForDateRange,
  listRecentPosts,
} from "@/lib/db";
import { getRotation, calculateMotivation } from "@/lib/daily-planner";
import { getAllTemplates } from "@/lib/templates";
import type { DailyActionPlan, DailyTask, Niche } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  // Fetch all active products
  const products = await listActiveProductsForDailyPlan();

  // Get today's posts
  const todaysPosts = await listPostsForDateRange(todayStart, todayEnd);

  const hasPinterest = todaysPosts.some((p) => p.platform === "pinterest");
  const hasReddit = todaysPosts.some((p) => p.platform === "reddit");

  // Get recent template IDs to avoid repeats
  const recentPosts = await listRecentPosts(10);
  const recentTemplateIds = recentPosts
    .map((p) => p.templateId)
    .filter(Boolean) as string[];

  // Get all templates for rotation
  const allTemplates = getAllTemplates().map((t) => ({
    id: t.id,
    name: t.name,
    niche: t.niche,
    platform: t.platform,
  }));

  // Calculate rotation suggestion
  const rotation = getRotation(
    products.map((p) => ({ ...p, niche: p.niche as Niche })),
    allTemplates,
    now,
    recentTemplateIds
  );

  // Calculate motivation stats
  const motivation = calculateMotivation(
    products.map((p) => ({ ...p, niche: p.niche as Niche }))
  );

  // Weekly stats
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const postsThisWeek = await countPostsSince(weekStart);

  const [productCount, totalPosts] = await Promise.all([
    countProducts(),
    countPosts(),
  ]);

  // Build daily tasks
  const tasks: DailyTask[] = [
    {
      id: "generate-pinterest",
      title: "Generate a Pinterest pin",
      description: hasPinterest
        ? "Done! You created a Pinterest pin today."
        : "Create a Pinterest post for one of your products.",
      completed: hasPinterest,
      category: "generate-pinterest",
    },
    {
      id: "generate-reddit",
      title: "Generate a Reddit post",
      description: hasReddit
        ? "Done! You created a Reddit post today."
        : "Create a Reddit post for one of your products.",
      completed: hasReddit,
      category: "generate-reddit",
    },
    {
      id: "post-content",
      title: "Post your content",
      description: "Copy your generated posts and share them on Pinterest & Reddit.",
      completed: false,
      category: "post-content",
    },
    {
      id: "review",
      title: "Check your affiliate dashboard",
      description: "Log in to ClickBank or Digistore24 to check for new sales.",
      completed: false,
      category: "review",
    },
  ];

  const autoCompletedCount = tasks.filter((t) => t.completed).length;
  const progress = Math.round((autoCompletedCount / tasks.length) * 100);

  const plan: DailyActionPlan = {
    date: todayStart.toISOString().split("T")[0],
    tasks,
    progress,
    motivation,
    todaysPosts: { pinterest: hasPinterest, reddit: hasReddit },
    stats: { productCount, postsThisWeek, totalPosts },
  };

  return NextResponse.json({
    plan,
    rotation,
  });
}
