import React from "react";
import Link from "next/link";
import { anhSanPham } from "@/lib/san-pham";
import type { ThuongHieu } from "@/constants/trang-chu";

export default function ThuongHieuYeuThich({
  ds,
}: {
  ds: (ThuongHieu & { giamDen: number })[];
}) {
  if (ds.length === 0) return null;
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold text-brand md:mb-4 md:text-2xl">
        Thương hiệu yêu thích
      </h2>
      <ul className="no-scrollbar -mx-3 flex snap-x scroll-px-3 gap-3 overflow-x-auto px-3 md:mx-0 md:grid md:grid-cols-4 md:px-0 lg:grid-cols-6">
        {ds.map((t) => (
          <li
            key={t.ten}
            className="w-[38%] shrink-0 snap-start sm:w-[26%] md:w-auto"
          >
            <Link
              href={`/search?q=${encodeURIComponent(t.tuKhoa)}`}
              className="group flex h-full flex-col rounded-xl bg-white p-3 text-center transition-shadow hover:shadow-md"
            >
              <img
                src={anhSanPham(t.sanPham)}
                alt=""
                loading="lazy"
                className="aspect-square w-full object-contain transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none"
              />
              <span className="mt-3 truncate rounded-lg border border-gray-200 px-2 py-2 text-base font-bold text-brand">
                {t.ten}
              </span>
              <span
                className={`mt-2 text-sm font-semibold ${
                  t.giamDen > 0 ? "text-red-600" : "text-action"
                }`}
              >
                {t.giamDen > 0 ? `Giảm đến ${t.giamDen}%` : "Xem sản phẩm"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
