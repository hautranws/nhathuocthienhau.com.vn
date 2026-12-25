"use client";
import React, { useState } from "react";
import Link from "next/link";
import ProductCard, { type SanPhamThe } from "@/components/ProductCard";

export interface MucNhuCau {
  id: string;
  ten: string;
  href: string;
  sanPham: SanPhamThe[];
}

// "Bạn cần gì hôm nay?": bấm chọn nhu cầu, sản phẩm đổi ngay bên dưới
export default function NhuCau({ muc }: { muc: MucNhuCau[] }) {
  const [chon, setChon] = useState(muc[0]?.id);
  const dang = muc.find((m) => m.id === chon) || muc[0];
  if (!dang) return null;

  return (
    <section className="rounded-3xl bg-nen p-3 py-6 md:p-8">
      <h2 className="px-1 text-xl font-bold text-brand md:text-[1.75rem]">
        Bạn cần gì hôm nay?
      </h2>
      <div
        role="tablist"
        aria-label="Chọn nhu cầu"
        className="no-scrollbar -mx-3 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
      >
        {muc.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            id={`tab-${m.id}`}
            aria-selected={m.id === dang.id}
            aria-controls="nhu-cau"
            onClick={() => setChon(m.id)}
            className={`shrink-0 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
              m.id === dang.id
                ? "bg-green-600 text-white"
                : "bg-white text-brand hover:text-green-600"
            }`}
          >
            {m.ten}
          </button>
        ))}
      </div>
      <div
        id="nhu-cau"
        role="tabpanel"
        aria-labelledby={`tab-${dang.id}`}
        className="mt-4 md:mt-6"
      >
        <ul
          key={dang.id}
          className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5"
        >
          {dang.sanPham.slice(0, 10).map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
        <Link
          href={dang.href}
          className="mt-5 block text-center text-sm font-bold text-action hover:underline"
        >
          Xem thêm {dang.ten.toLowerCase()}
        </Link>
      </div>
    </section>
  );
}
