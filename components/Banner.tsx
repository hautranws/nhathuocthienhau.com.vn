"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { anhSanPham } from "@/lib/san-pham";
import { HIEN_BANNER_ADMIN, type BannerTrangChu } from "@/constants/trang-chu";

// Banner động đầu trang. Nội dung sửa ở constants/trang-chu.ts

interface AdminBanner {
  id: number;
  image_url: string;
  placement?: "desktop" | "mobile" | null;
}

type Slide =
  | { loai: "code"; key: string; banner: BannerTrangChu }
  | { loai: "admin"; key: string; image_url: string };

const THOI_GIAN_CHUYEN = 5500;

function NoiDung({ banner, hien }: { banner: BannerTrangChu; hien: boolean }) {
  return (
    <div
      style={{ backgroundColor: banner.mau }}
      className="flex h-full flex-col px-5 pb-9 pt-6 md:flex-row md:items-center md:gap-2 md:py-4 md:pl-16 md:pr-14">
      <div className={`md:w-[40%] ${hien ? "banner-vao" : ""}`}>
        <h2 className="text-balance text-2xl font-bold leading-tight text-brand lg:text-[2rem]">
          {banner.tieuDe}
        </h2>
        {banner.moTa && (
          <p className="mt-2 text-sm text-gray-600 md:text-base">
            {banner.moTa}
          </p>
        )}
        <Link
          href={banner.href}
          className="mt-4 inline-block rounded-full bg-action px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-action-dark md:mt-6"
        >
          {banner.nut}
        </Link>
      </div>

      <div className="mt-3 flex min-h-0 flex-1 items-center justify-center gap-2 md:mt-0 md:h-full">
        {banner.sanPham.map((ma, i) => (
          <Link
            key={ma}
            href={`/product/${ma}`}
            aria-label="Xem sản phẩm trong banner"
            className={`flex h-full min-w-0 flex-1 items-center justify-center mix-blend-multiply ${
              hien ? "banner-vao" : ""
            }`}
            style={{ animationDelay: `${120 + i * 110}ms` }}
          >
            <img
              src={anhSanPham(ma)}
              alt=""
              decoding="async"
              className="max-h-full max-w-full scale-110 object-contain"
            />
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Banner({
  banners,
  nho = false,
}: {
  banners: BannerTrangChu[];
  nho?: boolean; // dải banner thấp hơn, đặt giữa trang
}) {
  const [adminBanners, setAdminBanners] = useState<AdminBanner[]>([]);
  const [viTri, setViTri] = useState(0);
  const [tamDung, setTamDung] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [chamX, setChamX] = useState<number | null>(null);

  // Banner tải lên từ trang Admin (chỉ lấy khi HIEN_BANNER_ADMIN = true)
  useEffect(() => {
    if (!HIEN_BANNER_ADMIN || nho) return;
    const updateViewport = () => setIsMobile(window.innerWidth < 768);
    updateViewport();
    window.addEventListener("resize", updateViewport);
    supabase
      .from("banners_thienhau")
      .select("*")
      .eq("active", true)
      .order("id", { ascending: false })
      .limit(20)
      .then(({ data, error }) => {
        if (error) console.warn("Lỗi lấy danh sách banner:", error);
        else setAdminBanners((data as AdminBanner[]) || []);
      });
    return () => window.removeEventListener("resize", updateViewport);
  }, [nho]);

  const mobile = adminBanners.filter((b) => b.placement === "mobile");
  const desktop = adminBanners.filter((b) => b.placement !== "mobile");
  const uuTien = isMobile ? mobile : desktop;
  const adminHopLe = uuTien.length > 0 ? uuTien : adminBanners;

  const slides: Slide[] = [
    ...banners.map(
      (banner): Slide => ({ loai: "code", key: banner.tieuDe, banner }),
    ),
    ...adminHopLe.map(
      (b): Slide => ({
        loai: "admin",
        key: `admin-${b.id}`,
        image_url: b.image_url,
      }),
    ),
  ];
  const tong = slides.length;
  const hienTai = tong > 0 ? viTri % tong : 0;

  const chuyen = useCallback(
    (buoc: number) => setViTri((v) => (v + buoc + tong) % tong),
    [tong],
  );

  // Tự chuyển; dừng khi rê chuột/focus vào hoặc khi máy bật "giảm chuyển động"
  useEffect(() => {
    if (tong < 2 || tamDung) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => chuyen(1), THOI_GIAN_CHUYEN);
    return () => clearInterval(timer);
  }, [tong, tamDung, chuyen, hienTai]);

  if (tong === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={nho ? "Banner giữa trang" : "Banner trang chủ"}
      onMouseEnter={() => setTamDung(true)}
      onMouseLeave={() => setTamDung(false)}
      onFocus={() => setTamDung(true)}
      onBlur={() => setTamDung(false)}
      onTouchStart={(e) => setChamX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (chamX === null) return;
        const lech = e.changedTouches[0].clientX - chamX;
        if (Math.abs(lech) > 40) chuyen(lech < 0 ? 1 : -1);
        setChamX(null);
      }}
      className={`relative w-full overflow-hidden rounded-2xl bg-white ${
        nho ? "h-[340px] md:h-[250px]" : "h-[370px] md:h-[360px]"
      }`}
    >
      {slides.map((slide, i) => (
        <div
          key={slide.key}
          inert={i !== hienTai}
          className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${
            i === hienTai ? "opacity-100" : "opacity-0"
          }`}
        >
          {slide.loai === "code" ? (
            <NoiDung banner={slide.banner} hien={i === hienTai} />
          ) : (
            <img
              src={slide.image_url}
              alt="Banner Nhà Thuốc Thiên Hậu"
              className="h-full w-full object-contain"
            />
          )}
        </div>
      ))}

      {tong > 1 && (
        <>
          <button
            type="button"
            onClick={() => chuyen(-1)}
            aria-label="Banner trước"
            className="absolute left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-brand hover:bg-gray-50 md:flex"
          >
            <ChevronLeft size={20} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => chuyen(1)}
            aria-label="Banner tiếp theo"
            className="absolute right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-brand hover:bg-gray-50 md:flex"
          >
            <ChevronRight size={20} aria-hidden />
          </button>
          <div className="absolute inset-x-0 bottom-1 z-10 flex justify-center">
            {slides.map((slide, i) => (
              <button
                key={slide.key}
                type="button"
                onClick={() => setViTri(i)}
                aria-label={`Xem banner ${i + 1}`}
                aria-current={i === hienTai}
                className="p-2"
              >
                <span
                  className={`block h-2 rounded-full transition-all ${
                    i === hienTai ? "w-6 bg-action" : "w-2 bg-gray-300"
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
