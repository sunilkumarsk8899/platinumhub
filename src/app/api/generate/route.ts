import { NextResponse } from "next/server";
import { getProductById } from "@/lib/db";
import { generateSchema } from "@/lib/validation";
import { getTemplateById } from "@/lib/templates";
import type { ProductData } from "@/types";

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = generateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { productId, platform, templateId, aiEnhance } = parsed.data;

  const product = await getProductById(productId);
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const template = getTemplateById(templateId);
  if (!template) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 });
  }

  if (template.platform !== platform) {
    return NextResponse.json({ error: "Template platform mismatch" }, { status: 400 });
  }

  const productData: ProductData = {
    id: product.id,
    name: product.name,
    niche: product.niche as ProductData["niche"],
    affiliateNetwork: product.affiliateNetwork as ProductData["affiliateNetwork"],
    affiliateLink: product.affiliateLink,
    description: product.description,
    price: product.price,
    commission: product.commission,
    isActive: product.isActive,
  };

  let content = template.generate(productData);

  // AI enhancement placeholder — will be wired up in settings
  if (aiEnhance) {
    // TODO: fetch API key from settings, call OpenAI/Claude to enhance content
    // For now, return template output with a flag
  }

  return NextResponse.json({
    platform,
    templateId,
    templateName: template.name,
    aiEnhanced: aiEnhance,
    content,
  });
}
