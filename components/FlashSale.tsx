"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Zap } from "lucide-react";
import ProductRow from "@/components/ProductRow";
import type { SanPhamThe } from "@/components/ProductCard";

// Khung xanh nổi bật dưới banner.
// Có sản phẩm flash sale (đặt ở Admin > Flash Sale): hiện giờ và đồng hồ đếm ngược.
// Chưa có: hiện các sản phẩm gợi ý với giá bình thường.

interface Dot {
  id: string;
  batDau: number;
  ketThuc: number;
  sanPham: SanPhamThe[];
}

const MUI_GIO = "Asia/Ho_Chi_Minh";
const gio = (t: number) =>
  new Date(t).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: MUI_GIO,
  });
const ngay = (t: number) =>
  new Date(t).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    timeZone: MUI_GIO,
  });
const haiSo = (n: number) => String(n).padStart(2, "0");

export default function FlashSale({
  flash,
  goiY,
  tieuDeGoiY,
}: {
  flash: SanPhamThe[];
  goiY: SanPhamThe[];
  tieuDeGoiY: string;
}) {
  // null khi máy chủ dựng trang, để đồng hồ không lệch giữa máy chủ và trình duyệt
  const [luc, setLuc] = useState<number | null>(null);
  const [chon, setChon] = useState<string | null>(null);

  useEffect(() => {
    setLuc(Date.now());
    if (flash.length === 0) return;
    const t = setInterval(() => setLuc(Date.now()), 1000);
    return () => clearInterval(t);
  }, [flash.length]);

  // Gom các món cùng giờ thành một đợt
  const cacDot = useMemo(() => {
    const m = new Map<string, Dot>();
    for (const p of flash) {
      const batDau = new Date(p.flash_sale_start || "").getTime();
      const ketThuc = new Date(p.flash_sale_end || "").getTime();
      if (!(ketThuc > batDau)) continue;
      const id = `${batDau}-${ketThuc}`;
      if (!m.has(id)) m.set(id, { id, batDau, ketThuc, sanPham: [] });
      m.get(id)!.sanPham.push(p);
    }
    return [...m.values()].sort((a, b) => a.batDau - b.batDau);
  }, [flash]);

  const conHan = luc === null ? cacDot : cacDot.filter((d) => d.ketThuc > luc);
  const dot = conHan.find((d) => d.id === chon) || conHan[0];
  const dangChay = !!dot && luc !== null && luc >= dot.batDau;
  const conLai =
    dot && luc !== null
      ? Math.max(
          0,
          Math.floor(((dangChay ? dot.ketThuc : dot.batDau) - luc) / 1000),
        )
      : null;
  const sanPham = dot ? dot.sanPham : goiY;

  if (sanPham.length === 0) return null;
  const tieuDe = dot ? "Flash Sale giá tốt" : tieuDeGoiY;

  return (
    <section
      id="noi-bat"
      className="scroll-mt-44 overflow-hidden rounded-2xl bg-gradient-to-b from-[#0a2a94] to-[#1546d0]"
    >
      <div className="relative flex items-center justify-center gap-3 px-4 pb-2 pt-4 md:pb-3 md:pt-5">
        {dot && (
          <Zap
            aria-hidden
            className="h-8 w-8 fill-[#ffc42e] text-[#ffc42e] md:h-12 md:w-12"
          />
        )}
        <h2 className="chu-le-hoi text-center text-[1.7rem] leading-tight md:text-5xl">
          <span className="chu-noi" data-chu={tieuDe}>
            <span>{tieuDe}</span>
          </span>
        </h2>
      </div>

      <div className="m-2 mt-0 rounded-xl bg-[#eef6ff] p-3 md:m-3 md:mt-0">
        {conHan.length > 1 && (
          <div className="no-scrollbar -mx-3 -mt-3 mb-3 flex overflow-x-auto border-b border-blue-100">
            {conHan.map((d) => {
              const chay = luc !== null && luc >= d.batDau;
              const dang = d.id === dot.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={dang}
                  onClick={() => setChon(d.id)}
                  className={`flex-1 whitespace-nowrap border-b-[3px] px-5 py-2.5 text-center text-sm ${
                    dang
                      ? "border-red-600 bg-red-50 text-red-600"
                      : "border-transparent text-gray-900"
                  }`}
                >
                  <span className="block font-bold">
                    {gio(d.batDau)} - {gio(d.ketThuc)}, {ngay(d.batDau)}
                  </span>
                  {chay ? "Đang diễn ra" : "Sắp diễn ra"}
                </button>
              );
            })}
          </div>
        )}

        {dot && conLai !== null && (
          <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-gray-900">
            {dangChay ? "Kết thúc sau" : "Bắt đầu sau"}
            {[
              Math.floor(conLai / 3600),
              Math.floor(conLai / 60) % 60,
              conLai % 60,
            ].map((n, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span aria-hidden>:</span>}
                <span className="min-w-8 rounded-md bg-red-600 px-1.5 py-1 text-center font-bold tabular-nums text-white">
                  {haiSo(n)}
                </span>
              </React.Fragment>
            ))}
          </p>
        )}

        <ProductRow
          key={dot ? `${dot.id}-${dangChay}` : "goi-y"}
          tieuDe={tieuDe}
          anTieuDe
          sanPham={sanPham}
        />

        {dot && (
          <Link
            href="/uu-dai"
            className="mx-auto mt-3 flex w-fit items-center gap-1 py-1 text-sm font-semibold text-action hover:underline"
          >
            Xem tất cả ưu đãi <ChevronRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </section>
  );
}
