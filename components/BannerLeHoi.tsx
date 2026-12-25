import React from "react";
import Link from "next/link";
import { CHIEN_DICH } from "@/constants/trang-chu";

// Banner lớn đầu trang. Chữ sửa ở constants/trang-chu.ts

const HOA = [
  { trai: 3, co: 26, lau: 13, cho: -2, lech: 60, dung: 18 },
  { trai: 14, co: 16, lau: 17, cho: -9, lech: -40, dung: 78 },
  { trai: 27, co: 20, lau: 15, cho: -5, lech: 50, dung: 4 },
  { trai: 41, co: 15, lau: 19, cho: -14, lech: 70, dung: 88 },
  { trai: 52, co: 24, lau: 14, cho: -7, lech: -50, dung: 6 },
  { trai: 66, co: 17, lau: 18, cho: -1, lech: 40, dung: 2 },
  { trai: 79, co: 22, lau: 16, cho: -11, lech: -60, dung: 5 },
  { trai: 91, co: 28, lau: 13, cho: -6, lech: -30, dung: 24 },
];

function HoaMai({ co }: { co: number }) {
  return (
    <svg width={co} height={co} viewBox="-12 -12 24 24" aria-hidden>
      {[0, 72, 144, 216, 288].map((g) => (
        <ellipse
          key={g}
          cy="-6"
          rx="4.6"
          ry="5.6"
          fill="#ffcd38"
          transform={`rotate(${g})`}
        />
      ))}
      <circle r="2.4" fill="#e08a00" />
    </svg>
  );
}

export default function BannerLeHoi({ giamDen }: { giamDen: number }) {
  return (
    <section
      aria-labelledby="chien-dich"
      className="relative overflow-hidden bg-blue-100"
    >
      {HOA.map((h) => (
        <span
          key={h.trai}
          aria-hidden
          className="hoa-mai"
          style={
            {
              left: `${h.trai}%`,
              "--lau": `${h.lau}s`,
              "--cho": `${h.cho}s`,
              "--lech": `${h.lech}px`,
              "--dung": `${h.dung}%`,
            } as React.CSSProperties
          }
        >
          <HoaMai co={h.co} />
        </span>
      ))}

      <div className="container relative mx-auto grid items-center gap-x-10 gap-y-6 px-4 py-7 md:grid-cols-2 md:py-10">
        <div>
          <h2
            id="chien-dich"
            className="chu-le-hoi text-[4rem] leading-[0.85] text-green-600 sm:text-7xl lg:text-8xl"
          >
            {CHIEN_DICH.dong1}{" "}
            <span className="text-blue-500">{CHIEN_DICH.dong2}</span>
          </h2>
          <p className="mt-4 text-pretty text-xl font-bold leading-snug text-brand md:text-2xl lg:text-3xl">
            {giamDen > 0 ? (
              <>
                {CHIEN_DICH.moTa}{" "}
                <span className="whitespace-nowrap rounded-lg bg-mai px-2">
                  giảm đến {giamDen}%
                </span>
              </>
            ) : (
              CHIEN_DICH.khiChuaGiam
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={giamDen > 0 ? "/uu-dai" : "#noi-bat"}
              className="rounded-xl bg-green-600 px-7 py-3.5 font-bold text-white transition-colors hover:bg-green-700"
            >
              {CHIEN_DICH.nut}
            </Link>
            <Link
              href="/he-thong-nha-thuoc"
              className="rounded-xl bg-white px-6 py-3.5 font-bold text-action transition-colors hover:text-action-dark"
            >
              Ghé nhà thuốc
            </Link>
          </div>
        </div>
        <div className="nhip-nhang mx-auto w-full max-w-md md:max-w-none">
          <img
            src="/trang-chu/le-hoi.webp"
            alt="Các sản phẩm đang bán tại Nhà Thuốc Thiên Hậu"
            width={1200}
            height={569}
            fetchPriority="high"
            className="h-auto w-full"
          />
        </div>
      </div>
    </section>
  );
}
