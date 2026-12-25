"use client";
import React, { useEffect, useMemo, useState } from "react";
import KhoiSanPham from "@/components/KhoiSanPham";
import type { SanPhamThe } from "@/components/ProductCard";

// Khối nổi bật ngay dưới banner.
// Có Flash Sale (đặt ở Admin > Giảm giá): hiện giờ và đồng hồ đếm ngược.
// Chưa có: hiện các sản phẩm gợi ý với giá bình thường.

interface Dot {
  id: string;
  batDau: number;
  ketThuc: number;
  sanPham: SanPhamThe[];
}

const MUI_GIO = "Asia/Ho_Chi_Minh";
const gioNgay = (t: number) =>
  new Date(t).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "numeric",
    timeZone: MUI_GIO,
  });
const haiSo = (n: number) => String(n).padStart(2, "0");

export default function FlashSale({
  flash,
  goiY,
  tieuDeGoiY,
  moTaGoiY,
}: {
  flash: SanPhamThe[];
  goiY: SanPhamThe[];
  tieuDeGoiY: string;
  moTaGoiY: string;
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

  if (!dot) {
    return (
      <KhoiSanPham
        id="noi-bat"
        tieuDe={tieuDeGoiY}
        moTa={moTaGoiY}
        mau="xanhLa"
        href="/category/Thực phẩm chức năng"
        sanPham={goiY}
      />
    );
  }

  const dangChay = luc !== null && luc >= dot.batDau;
  const conLai =
    luc === null
      ? null
      : Math.max(
          0,
          Math.floor(((dangChay ? dot.ketThuc : dot.batDau) - luc) / 1000),
        );

  return (
    <KhoiSanPham
      key={`${dot.id}-${dangChay}`}
      id="noi-bat"
      tieuDe="Giá tốt trong giờ"
      mau="xanhLa"
      href="/uu-dai"
      nut="Mọi ưu đãi"
      sanPham={dot.sanPham}
    >
      {conLai !== null && (
        <div className="mt-3 md:mt-5">
          <p className="text-sm">{dangChay ? "Còn lại" : "Bắt đầu sau"}</p>
          <p className="text-3xl font-bold tabular-nums text-mai md:text-4xl">
            {haiSo(Math.floor(conLai / 3600))}:
            {haiSo(Math.floor(conLai / 60) % 60)}:{haiSo(conLai % 60)}
          </p>
        </div>
      )}
      {conHan.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2 md:mb-4 md:mt-5 md:flex-col">
          {conHan.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={d.id === dot.id}
              onClick={() => setChon(d.id)}
              className={`rounded-lg px-3 py-2 text-left text-sm ${
                d.id === dot.id
                  ? "bg-white font-bold text-green-700"
                  : "bg-green-700 text-white hover:bg-green-800"
              }`}
            >
              {gioNgay(d.batDau)}
            </button>
          ))}
        </div>
      )}
    </KhoiSanPham>
  );
}
