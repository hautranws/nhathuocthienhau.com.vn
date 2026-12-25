"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard, { type SanPhamThe } from "@/components/ProductCard";

// Một hàng sản phẩm lướt ngang, có nút trái/phải trên máy tính
export default function ProductRow({
  id,
  tieuDe,
  moTa,
  href,
  sanPham,
  khung = false,
  anTieuDe = false,
}: {
  id?: string;
  tieuDe: string;
  moTa?: string;
  href?: string;
  sanPham: SanPhamThe[];
  anTieuDe?: boolean; // khi khung bên ngoài đã có tiêu đề
  khung?: boolean; // true = đặt trong khung xanh, tiêu đề là thẻ đỏ
}) {
  const hang = useRef<HTMLUListElement>(null);
  const [trai, setTrai] = useState(false);
  const [phai, setPhai] = useState(false);

  const capNhat = useCallback(() => {
    const el = hang.current;
    if (!el) return;
    setTrai(el.scrollLeft > 4);
    setPhai(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    capNhat();
    window.addEventListener("resize", capNhat);
    return () => window.removeEventListener("resize", capNhat);
  }, [capNhat, sanPham.length]);

  const cuon = (huong: number) => {
    const el = hang.current;
    if (!el) return;
    const giam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: huong * el.clientWidth * 0.8,
      behavior: giam ? "auto" : "smooth",
    });
  };

  if (sanPham.length === 0) return null;

  return (
    <section
      id={id}
      className={
        khung
          ? "relative scroll-mt-44 rounded-2xl bg-gradient-to-b from-[#0b2fa0] to-[#123fc4] p-3 pt-12 md:p-4 md:pt-14"
          : "scroll-mt-36"
      }
    >
      {khung && (
        <h2 className="the-do absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap px-10 pb-2 pt-1.5 text-base font-bold text-white md:px-14 md:text-lg">
          {tieuDe}
        </h2>
      )}
      <div
        className={
          khung || anTieuDe
            ? "hidden"
            : "mb-3 flex items-end justify-between gap-4 md:mb-4"
        }
      >
        <div>
          <h2 className="text-lg font-bold text-brand md:text-2xl">{tieuDe}</h2>
          {moTa && <p className="mt-0.5 text-sm text-gray-600">{moTa}</p>}
        </div>
        {href && (
          <Link
            href={href}
            className="flex shrink-0 items-center gap-1 py-1 text-sm font-semibold text-action hover:underline"
          >
            Xem tất cả
            <ChevronRight size={16} aria-hidden />
          </Link>
        )}
      </div>

      <div className="relative">
        <ul
          ref={hang}
          onScroll={capNhat}
          className={`no-scrollbar flex snap-x gap-3 overflow-x-auto ${
            khung || anTieuDe
              ? ""
              : "-mx-3 scroll-px-3 px-3 pb-1 md:mx-0 md:scroll-px-0 md:px-0"
          }`}
        >
          {sanPham.map((p) => (
            <li
              key={p.id}
              className="w-[44%] shrink-0 snap-start sm:w-[30%] md:w-[calc((100%-2.25rem)/4)] lg:w-[calc((100%-3rem)/5)] xl:w-[calc((100%-3.75rem)/6)]"
            >
              <ProductCard product={p} />
            </li>
          ))}
        </ul>

        {trai && (
          <button
            type="button"
            onClick={() => cuon(-1)}
            aria-label={`${tieuDe}: xem sản phẩm trước`}
            className="absolute -left-4 top-1/3 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-brand shadow-md hover:bg-gray-50 md:flex"
          >
            <ChevronLeft size={22} aria-hidden />
          </button>
        )}
        {phai && (
          <button
            type="button"
            onClick={() => cuon(1)}
            aria-label={`${tieuDe}: xem thêm sản phẩm`}
            className="absolute -right-4 top-1/3 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-brand shadow-md hover:bg-gray-50 md:flex"
          >
            <ChevronRight size={22} aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
}
