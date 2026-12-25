"use client";
import React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format-price";
import { anhSanPham, donViDangBan, phanTramGiam } from "@/lib/san-pham";
import type { SanPhamThe } from "@/components/ProductCard";

// Bán chạy: thẻ nằm ngang, gọn. Điện thoại lướt từng cột 3 món.
export default function BanChay({ sanPham }: { sanPham: SanPhamThe[] }) {
  const { addToCart } = useCart();
  if (sanPham.length === 0) return null;

  return (
    <section id="ban-chay" className="scroll-mt-40">
      <h2 className="mb-4 text-xl font-bold text-brand md:text-[1.75rem]">
        Khách hay mua
      </h2>
      <ul className="no-scrollbar -mx-3 grid snap-x scroll-px-3 auto-cols-[84%] grid-flow-col grid-rows-3 gap-3 overflow-x-auto px-3 md:mx-0 md:auto-cols-auto md:grid-flow-row md:grid-cols-2 md:grid-rows-none md:gap-4 md:px-0 xl:grid-cols-3">
        {sanPham.slice(0, 9).map((p) => {
          const ds = donViDangBan(p);
          const dv = ds[ds.length - 1];
          const giam = phanTramGiam(dv);
          const isRx = p.category === "Thuốc" && p.is_prescription === true;
          return (
            <li
              key={p.id}
              className="flex snap-start items-center gap-3 rounded-2xl border border-blue-100 bg-white p-2.5 transition-colors hover:border-blue-300"
            >
              <Link
                href={`/product/${p.id}`}
                tabIndex={-1}
                aria-hidden
                className="h-24 w-24 shrink-0 rounded-xl bg-nen p-1.5"
              >
                <img
                  src={anhSanPham(p.id)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-contain mix-blend-multiply"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold leading-5 text-gray-900">
                  <Link
                    href={`/product/${p.id}`}
                    title={p.title}
                    className="line-clamp-2 hover:text-action"
                  >
                    {p.title}
                  </Link>
                </h3>
                {isRx ? (
                  <p className="mt-1.5 text-sm text-gray-600">
                    Thuốc kê đơn, cần tư vấn
                  </p>
                ) : (
                  <p className="mt-1.5 truncate">
                    <b className="text-action">{formatPrice(dv.price)}đ</b>
                    <span className="text-xs text-gray-600">
                      {" "}
                      / {dv.unit_name}
                    </span>
                    {giam > 0 && (
                      <span className="ml-2 rounded-md bg-mai px-1.5 py-0.5 text-xs font-bold text-brand">
                        -{giam}%
                      </span>
                    )}
                  </p>
                )}
              </div>
              {!isRx && (
                <button
                  type="button"
                  aria-label={`Thêm ${p.title} vào giỏ`}
                  onClick={() =>
                    addToCart({
                      id: p.id,
                      title: p.title,
                      price: dv.price,
                      unit: dv.unit_name,
                      sku: dv.sku,
                    })
                  }
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-600 text-white transition-colors hover:bg-green-700"
                >
                  <Plus size={20} aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
