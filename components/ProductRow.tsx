import React from "react";
import Link from "next/link";
import HangSanPham from "@/components/HangSanPham";
import type { SanPhamThe } from "@/components/ProductCard";

// Hàng sản phẩm đơn giản: tiêu đề ở trên, thẻ lướt ngang bên dưới
export default function ProductRow({
  id,
  tieuDe,
  href,
  sanPham,
}: {
  id?: string;
  tieuDe: string;
  href?: string;
  sanPham: SanPhamThe[];
}) {
  if (sanPham.length === 0) return null;
  return (
    <section id={id} className="scroll-mt-40">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-bold text-brand md:text-[1.75rem]">
          {tieuDe}
        </h2>
        {href && (
          <Link
            href={href}
            className="shrink-0 text-sm font-bold text-action hover:underline"
          >
            Xem tất cả
          </Link>
        )}
      </div>
      <HangSanPham sanPham={sanPham} ten={tieuDe} rong />
    </section>
  );
}
