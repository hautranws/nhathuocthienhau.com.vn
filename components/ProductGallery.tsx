"use client";
import React, { useState } from "react";

export default function ProductGallery({
  images,
  title,
  isOutOfStock = false,
}: {
  images: string[];
  title: string;
  isOutOfStock?: boolean;
}) {
  const [viTri, setViTri] = useState(0);

  return (
    <div>
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-white">
        <img
          src={images[viTri] || images[0]}
          alt={title}
          className="h-full w-full object-contain"
        />
        {isOutOfStock && (
          <span className="absolute inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-gray-800 px-4 py-1.5 text-sm font-semibold text-white">
            Tạm hết hàng
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto p-0.5">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              onClick={() => setViTri(i)}
              aria-label={`Xem ảnh ${i + 1}`}
              aria-current={i === viTri}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white md:h-20 md:w-20 ${
                i === viTri
                  ? "border-action"
                  : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <img
                src={img}
                alt=""
                loading="lazy"
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
