import React from "react";
import Link from "next/link";
import { anhSanPham } from "@/lib/san-pham";
import type { ThuongHieu } from "@/constants/trang-chu";

// Các hãng nhà thuốc đang bán, bày thành ô nằm ngang gọn
export default function HangTinDung({
  ds,
}: {
  ds: (ThuongHieu & { giamDen: number })[];
}) {
  if (ds.length === 0) return null;
  return (
    <section className="grid gap-4 md:grid-cols-[240px_1fr] md:gap-5 lg:grid-cols-[270px_1fr]">
      <div>
        <h2 className="text-balance text-xl font-bold text-brand md:text-[1.75rem] md:leading-tight">
          Các hãng có tại Thiên Hậu
        </h2>
        <p className="mt-1.5 text-gray-600 md:mt-3">
          Chọn hãng bạn quen dùng để xem mọi sản phẩm đang có.
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-2.5 md:gap-3 lg:grid-cols-3 xl:grid-cols-4">
        {ds.map((t) => (
          <li key={t.ten}>
            <Link
              href={`/search?q=${encodeURIComponent(t.tuKhoa)}`}
              className="flex h-full items-center gap-2.5 rounded-2xl bg-nen p-2 pr-3 transition-colors hover:bg-blue-100"
            >
              <span className="h-14 w-14 shrink-0 rounded-xl bg-white p-1 md:h-16 md:w-16">
                <img
                  src={anhSanPham(t.sanPham)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-brand md:text-base">
                  {t.ten}
                </span>
                {t.giamDen > 0 && (
                  <span className="mt-0.5 inline-block rounded-md bg-mai px-1.5 text-xs font-bold text-brand">
                    Đến -{t.giamDen}%
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
