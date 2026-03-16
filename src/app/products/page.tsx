import Link from "next/link";
import { listProducts } from "@/lib/db";
import { getNicheLabel, getNicheColor } from "@/lib/constants";
import { DeleteProductButton } from "./delete-button";
import { ProductCatalog } from "./product-catalog";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  try {
    const products = await listProducts();

    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">Products</h1>
          <Link
            href="/products/new"
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            + Add Product
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
            <p className="text-gray-500 mb-4">No products yet</p>
            <Link
              href="/products/new"
              className="text-purple-400 hover:text-purple-300 text-sm underline"
            >
              Add your first product
            </Link>
          </div>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-left text-gray-500">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Niche</th>
                  <th className="px-5 py-3 font-medium">Network</th>
                  <th className="px-5 py-3 font-medium">Price</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-800/50">
                    <td className="px-5 py-3 text-white font-medium">{p.name}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full text-white ${getNicheColor(
                          p.niche as "health" | "wealth" | "spiritual"
                        )}`}
                      >
                        {getNicheLabel(p.niche as "health" | "wealth" | "spiritual")}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-400 capitalize">{p.affiliateNetwork}</td>
                    <td className="px-5 py-3 text-gray-400">
                      {p.price ? `$${p.price}` : "-"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/products/${p.id}`}
                          className="text-gray-400 hover:text-white text-xs px-2 py-1 rounded border border-gray-700 hover:border-gray-600 transition-colors"
                        >
                          Edit
                        </Link>
                        <DeleteProductButton id={p.id} name={p.name} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ProductCatalog />
      </div>
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown database error";

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Products</h1>
          <Link
            href="/products/new"
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            + Add Product
          </Link>
        </div>

        <div className="bg-red-950/30 border border-red-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-red-200 mb-2">Database connection problem</h2>
          <p className="text-sm text-red-100 mb-3">
            The products page could not load because the server could not read the MySQL database.
          </p>
          <p className="text-sm text-red-300 break-words">{message}</p>
          <p className="text-xs text-red-200/80 mt-4">
            Check `DATABASE_URL`, then open `/api/init-db` to confirm the tables can be created.
          </p>
        </div>

        <ProductCatalog />
      </div>
    );
  }
}
