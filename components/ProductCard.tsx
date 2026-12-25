"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format-price";
import { anhSanPham, donViDangBan, phanTramGiam } from "@/lib/san-pham";
import CoQuocGia from "@/components/CoQuocGia";

export interface SanPhamThe {
  id: number;
  title: string;
  price: number | string;
  old_price?: number | string | null;
  unit?: string | null;
  specification?: string | null;
  category?: string | null;
  is_prescription?: boolean | null;
  conversion_units?: unknown;
  sku?: string | null;
  is_out_of_stock?: boolean | null;
  origin?: string | null;
  is_flash_sale?: boolean | null;
  flash_sale_price?: number | string | null;
  flash_sale_start?: string | null;
  flash_sale_end?: string | null;
}

const LINK_ZALO = "https://zalo.me/0988991837";

export default function ProductCard({ product }: { product: SanPhamThe }) {
  const { addToCart } = useCart();
  const units = useMemo(() => donViDangBan(product), [product]);
  const [chon, setChon] = useState(units.length - 1);
  const donVi = units[chon] || units[0];

  const isRx = product.category === "Thuốc" && product.is_prescription === true;
  const hetHang = product.is_out_of_stock === true;
  const giamGia = phanTramGiam(donVi);

  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-gray-200 bg-white p-3 transition-shadow hover:shadow-md">
      {giamGia > 0 && !isRx && (
        <span className="absolute right-0 top-0 z-10 rounded-bl-xl rounded-tr-[11px] bg-gradient-to-r from-[#ff4d3d] to-[#d90429] px-2.5 py-1 text-xs font-bold text-white">
          -{giamGia}%
        </span>
      )}
      <CoQuocGia origin={product.origin} />
      {isRx && (
        <span className="absolute left-3 top-9 z-10 rounded bg-red-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
          Rx
        </span>
      )}

      <Link
        href={`/product/${product.id}`}
        tabIndex={-1}
        aria-hidden
        className="relative block aspect-square"
      >
        <img
          src={anhSanPham(product.id)}
          alt=""
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none ${
            hetHang ? "opacity-50" : ""
          }`}
        />
        {hetHang && (
          <span className="absolute inset-x-0 bottom-2 mx-auto w-fit rounded-full bg-gray-800 px-3 py-1 text-xs font-semibold text-white">
            Tạm hết hàng
          </span>
        )}
      </Link>

      <h3 className="mt-3 text-sm font-semibold leading-5 text-gray-900">
        <Link
          href={`/product/${product.id}`}
          title={product.title}
          className="line-clamp-2 min-h-10 hover:text-action"
        >
          {product.title}
        </Link>
      </h3>

      {/* Chừa sẵn chỗ để các thẻ cạnh nhau luôn thẳng hàng */}
      <div className="mt-2 flex h-7 items-center gap-1 overflow-hidden">
        {!isRx && units.length > 1 ? (
          units.map((dv, i) => (
            <button
              key={`${dv.unit_name}-${i}`}
              type="button"
              aria-pressed={i === chon}
              onClick={() => setChon(i)}
              className={`h-7 min-w-0 truncate rounded-md border px-2 text-xs ${
                i === chon
                  ? "border-action bg-white font-semibold text-action"
                  : "border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-400"
              }`}
            >
              {dv.unit_name}
            </button>
          ))
        ) : (
          <span className="truncate text-xs text-gray-500">
            {product.specification}
          </span>
        )}
      </div>

      <div className="mb-3 mt-2">
        {isRx ? (
          <p className="text-sm text-gray-600">Thuốc kê đơn, cần tư vấn</p>
        ) : (
          <>
            <p className="truncate text-base font-bold leading-6 text-action">
              {formatPrice(donVi.price)}đ
              <span className="text-sm font-normal text-gray-500">
                {" "}
                / {donVi.unit_name}
              </span>
            </p>
            {giamGia > 0 && (
              <p className="text-xs text-gray-500 line-through">
                {formatPrice(donVi.old_price)}đ
              </p>
            )}
          </>
        )}
      </div>

      {hetHang || isRx ? (
        <a
          href={LINK_ZALO}
          target="_blank"
          rel="noreferrer"
          className="mt-auto rounded-full border border-action py-2 text-center text-sm font-semibold text-action hover:bg-blue-50"
        >
          Hỏi dược sĩ
        </a>
      ) : (
        <button
          type="button"
          onClick={() =>
            addToCart({
              id: product.id,
              title: product.title,
              price: donVi.price,
              unit: donVi.unit_name,
              sku: donVi.sku,
            })
          }
          className="mt-auto rounded-full bg-gradient-to-r from-[#2f74ea] to-[#1449c4] py-2 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
        >
          Chọn mua
        </button>
      )}
    </article>
  );
}
