import { NextResponse } from "next/server";
import { createProduct, listProducts } from "@/lib/db";
import { productSchema } from "@/lib/validation";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const niche = searchParams.get("niche");
  const network = searchParams.get("network");

  const products = await listProducts({ niche, network });

  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = productSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const product = await createProduct(parsed.data);
  return NextResponse.json(product, { status: 201 });
}
