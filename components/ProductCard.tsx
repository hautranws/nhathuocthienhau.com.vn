"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format-price";
import { anhSanPham, donViDangBan, phanTramGiam } from "@/lib/san-pham";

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
  const giam = isRx ? 0 : phanTramGiam(donVi);
  const xuatXu = (product.origin || "").trim();

  return (
    <article className="group flex h-full flex-col">
      <Link
        href={`/product/${product.id}`}
        tabIndex={-1}
        aria-hidden
        className="relative block aspect-square rounded-2xl border border-blue-100 bg-white p-3 transition-colors group-hover:border-blue-300 md:p-4"
      >
        <img
          src={anhSanPham(product.id)}
          alt=""
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-contain ${hetHang ? "opacity-50" : ""}`}
        />
        {giam > 0 && (
          <span className="absolute left-2 top-2 rounded-lg bg-mai px-2 py-1 text-xs font-bold text-brand">
            Giảm {giam}%
          </span>
        )}
        {isRx && (
          <span className="absolute left-2 top-2 rounded-lg bg-red-600 px-2 py-1 text-xs font-bold text-white">
            Kê đơn
          </span>
        )}
        {hetHang && (
          <span className="absolute inset-x-2 bottom-2 rounded-lg bg-gray-800 py-1 text-center text-xs font-semibold text-white">
            Tạm hết hàng
          </span>
        )}
      </Link>

      <h3 className="mt-2.5 text-sm font-semibold leading-5 text-gray-900">
        <Link
          href={`/product/${product.id}`}
          title={product.title}
          className="line-clamp-2 min-h-10 hover:text-action"
        >
          {product.title}
        </Link>
      </h3>

      {/* Chừa sẵn một dòng để các thẻ cạnh nhau thẳng hàng */}
      <div className="mt-1.5 flex h-7 items-center gap-3 overflow-hidden text-xs">
        {!isRx && units.length > 1 ? (
          units.map((dv, i) => (
            <button
              key={`${dv.unit_name}-${i}`}
              type="button"
              aria-pressed={i === chon}
              onClick={() => setChon(i)}
              className={`h-7 min-w-0 truncate border-b-2 ${
                i === chon
                  ? "border-green-600 font-bold text-green-700"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              {dv.unit_name}
            </button>
          ))
        ) : (
          <span className="truncate text-gray-600">
            {[product.specification?.trim(), xuatXu.length <= 14 ? xuatXu : ""]
              .filter(Boolean)
              .join(", ")}
          </span>
        )}
      </div>

      <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
        {isRx || hetHang ? (
          <a
            href={LINK_ZALO}
            target="_blank"
            rel="noreferrer"
            className="w-full rounded-xl border border-green-600 py-2.5 text-center text-sm font-bold text-green-700 hover:bg-green-50"
          >
            Hỏi dược sĩ
          </a>
        ) : (
          <>
            <p className="min-w-0">
              {giam > 0 && (
                <s className="block text-xs text-gray-500">
                  {formatPrice(donVi.old_price)}đ
                </s>
              )}
              <b className="block text-base leading-6 text-action md:text-lg">
                {formatPrice(donVi.price)}đ
              </b>
              <span className="block truncate text-xs text-gray-600">
                / {donVi.unit_name}
              </span>
            </p>
            <button
              type="button"
              aria-label={`Thêm ${product.title} vào giỏ`}
              onClick={() =>
                addToCart({
                  id: product.id,
                  title: product.title,
                  price: donVi.price,
                  unit: donVi.unit_name,
                  sku: donVi.sku,
                })
              }
              className="flex h-11 shrink-0 items-center gap-1 rounded-xl bg-green-600 px-3 text-sm font-bold text-white transition-colors hover:bg-green-700"
            >
              <Plus size={18} aria-hidden />
              <span className="hidden sm:inline">Thêm</span>
            </button>
          </>
        )}
      </div>
    </article>
  );
}
