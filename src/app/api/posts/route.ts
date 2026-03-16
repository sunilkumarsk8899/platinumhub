import { NextResponse } from "next/server";
import { createPost, listPosts } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const platform = searchParams.get("platform");
  const niche = searchParams.get("niche");

  const posts = await listPosts({ platform, niche });
  return NextResponse.json(posts);
}

export async function POST(req: Request) {
  const body = await req.json();

  const post = await createPost({
    productId: body.productId,
    platform: body.platform,
    niche: body.niche,
    templateId: body.templateId,
    aiEnhanced: body.aiEnhanced ?? false,
    pinTitle: body.pinTitle,
    pinDescription: body.pinDescription,
    pinHashtags: body.pinHashtags ? JSON.stringify(body.pinHashtags) : null,
    pinImagePrompt: body.pinImagePrompt,
    redditTitle: body.redditTitle,
    redditBody: body.redditBody,
    redditSubreddits: body.redditSubreddits ? JSON.stringify(body.redditSubreddits) : null,
    imageId: body.imageId ?? null,
  });

  return NextResponse.json(post, { status: 201 });
}
