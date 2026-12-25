import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import HangSanPham from "@/components/HangSanPham";
import type { SanPhamThe } from "@/components/ProductCard";

const MAU = {
  xanhDuong: "bg-blue-600",
  xanhLa: "bg-green-600",
};

// Khối đặc trưng của Thiên Hậu: thẻ giới thiệu một màu + dãy sản phẩm.
// Máy tính: thẻ nằm bên trái. Điện thoại: thẻ nằm trên, sản phẩm lướt bên dưới.
export default function KhoiSanPham({
  id,
  tieuDe,
  moTa,
  href,
  nut = "Xem tất cả",
  mau = "xanhDuong",
  sanPham,
  children,
}: {
  id?: string;
  tieuDe: string;
  moTa?: string;
  href?: string;
  nut?: string;
  mau?: keyof typeof MAU;
  sanPham: SanPhamThe[];
  children?: React.ReactNode; // phần thêm trong thẻ, ví dụ đồng hồ đếm ngược
}) {
  if (sanPham.length === 0) return null;
  return (
    <section
      id={id}
      className="grid scroll-mt-40 gap-3 md:grid-cols-[240px_1fr] md:gap-5 lg:grid-cols-[270px_1fr]"
    >
      <div
        className={`flex flex-col rounded-2xl p-4 text-white md:p-6 ${MAU[mau]}`}
      >
        <h2 className="text-balance text-xl font-bold leading-tight md:text-[1.75rem]">
          {tieuDe}
        </h2>
        {moTa && (
          <p className="mt-1.5 text-sm leading-6 text-white/90 md:mt-3 md:text-base">
            {moTa}
          </p>
        )}
        {children}
        {href && (
          <Link
            href={href}
            className="mt-3 flex w-fit items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand transition-colors hover:bg-blue-50 md:mt-auto"
          >
            {nut} <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </div>
      <HangSanPham sanPham={sanPham} ten={tieuDe} />
    </section>
  );
}
