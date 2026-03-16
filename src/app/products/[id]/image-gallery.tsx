"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

interface ImageData {
  id: string;
  filename: string;
  createdAt: string | Date;
}

export function ImageGallery({
  productId,
  initialImages,
}: {
  productId: string;
  initialImages: ImageData[];
}) {
  const [images, setImages] = useState<ImageData[]>(initialImages);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;

    setUploading(true);

    for (const file of Array.from(files)) {
      const form = new FormData();
      form.append("file", file);
      form.append("productId", productId);

      const res = await fetch("/api/images", { method: "POST", body: form });
      if (res.ok) {
        const img = await res.json();
        setImages((prev) => [img, ...prev]);
      }
    }

    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this image?")) return;
    await fetch(`/api/images/${id}`, { method: "DELETE" });
    setImages((prev) => prev.filter((img) => img.id !== id));
    router.refresh();
  }

  return (
    <div>
      {/* Upload */}
      <div className="mb-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          multiple
          onChange={handleUpload}
          className="hidden"
          id="image-upload"
        />
        <label
          htmlFor="image-upload"
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
            uploading
              ? "bg-gray-800 text-gray-500 cursor-wait"
              : "bg-purple-600 hover:bg-purple-700 text-white"
          }`}
        >
          {uploading ? "Uploading..." : "Upload Images"}
        </label>
        <span className="text-xs text-gray-600 ml-3">JPG, PNG, GIF, WebP — max 10MB each</span>
      </div>

      {/* Gallery Grid */}
      {images.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 border-dashed rounded-xl p-10 text-center text-gray-600 text-sm">
          No images yet. Upload some to use with this product's posts.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {images.map((img) => (
            <div
              key={img.id}
              className="group relative bg-gray-900 border border-gray-800 rounded-lg overflow-hidden aspect-square"
            >
              <img
                src={`/uploads/${img.filename}`}
                alt=""
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => handleDelete(img.id)}
                className="absolute top-1.5 right-1.5 bg-black/70 hover:bg-red-600 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                title="Delete image"
              >
                x
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
