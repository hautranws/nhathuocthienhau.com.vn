"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import ProductCard, { type SanPhamThe } from "@/components/ProductCard";

// Dãy thẻ sản phẩm lướt ngang, nút trái phải nằm ở góc dưới trên máy tính
export default function HangSanPham({
  sanPham,
  ten,
  rong = false,
}: {
  sanPham: SanPhamThe[];
  ten: string; // dùng cho nút bấm của người khiếm thị
  rong?: boolean; // true khi không có thẻ giới thiệu bên trái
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

  const nut =
    "flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 text-action transition-colors hover:bg-blue-50 disabled:border-gray-200 disabled:text-gray-300 disabled:hover:bg-transparent";

  return (
    <div className="min-w-0">
      <ul
        ref={hang}
        onScroll={capNhat}
        className="no-scrollbar -mx-3 flex snap-x scroll-px-3 gap-3 overflow-x-auto px-3 md:mx-0 md:gap-4 md:scroll-px-0 md:px-0"
      >
        {sanPham.map((p) => (
          <li
            key={p.id}
            className={`w-[45%] shrink-0 snap-start sm:w-[31%] ${
              rong
                ? "md:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]"
                : "md:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]"
            }`}
          >
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
      {(trai || phai) && (
        <div className="mt-4 hidden justify-end gap-2 md:flex">
          <button
            type="button"
            onClick={() => cuon(-1)}
            disabled={!trai}
            aria-label={`${ten}: xem sản phẩm trước`}
            className={nut}
          >
            <ArrowLeft size={18} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => cuon(1)}
            disabled={!phai}
            aria-label={`${ten}: xem thêm sản phẩm`}
            className={nut}
          >
            <ArrowRight size={18} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
