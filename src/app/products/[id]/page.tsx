import { getProductWithImagesById } from "@/lib/db";
import { notFound } from "next/navigation";
import { ProductForm } from "../product-form";
import { ImageGallery } from "./image-gallery";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const product = await getProductWithImagesById(id);

    if (!product) {
      notFound();
    }

    return (
      <div>
        <h1 className="text-2xl font-bold text-white mb-6">Edit Product</h1>
        <ProductForm product={product} />

        <div className="mt-10 border-t border-gray-800 pt-8">
          <h2 className="text-lg font-semibold text-white mb-4">
            Product Images ({product.images.length})
          </h2>
          <ImageGallery productId={product.id} initialImages={product.images} />
        </div>
      </div>
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown database error";

    return (
      <div className="bg-red-950/30 border border-red-800 rounded-xl p-6">
        <h1 className="text-2xl font-bold text-red-200 mb-4">Product unavailable</h1>
        <p className="text-sm text-red-100 mb-3">
          This product page could not load because the server could not read the database.
        </p>
        <p className="text-sm text-red-300 break-words">{message}</p>
        <p className="text-xs text-red-200/80 mt-4">
          Check `DATABASE_URL` and visit `/api/init-db` to verify the database setup.
        </p>
      </div>
    );
  }
}
