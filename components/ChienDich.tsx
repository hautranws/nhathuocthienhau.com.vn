import React from "react";
import Link from "next/link";
import PhaoHoa from "@/components/PhaoHoa";
import { CHIEN_DICH } from "@/constants/trang-chu";

// Banner lễ hội lớn đầu trang. Chữ sửa ở constants/trang-chu.ts
export default function ChienDich({ giamDen }: { giamDen: number }) {
  return (
    <section className="relative" aria-labelledby="chien-dich">
      <PhaoHoa />
      <div className="container relative mx-auto grid items-center gap-x-6 px-4 pb-5 pt-5 md:grid-cols-[6fr_7fr] md:pb-8 md:pt-7">
        <div className="text-center">
          <h2 id="chien-dich" className="chu-le-hoi leading-[0.95]">
            <span
              className="chu-noi -rotate-3 text-5xl md:text-6xl lg:text-7xl"
              data-chu={CHIEN_DICH.dong1}
            >
              <span>{CHIEN_DICH.dong1}</span>
            </span>{" "}
            <span
              className="chu-noi vang -rotate-3 text-7xl md:text-8xl lg:text-9xl"
              data-chu={CHIEN_DICH.dong2}
            >
              <span>{CHIEN_DICH.dong2}</span>
            </span>
          </h2>

          <div className="mx-auto mt-3 w-fit max-w-full rounded-2xl bg-white px-5 py-3 text-brand shadow-[0_6px_0_#0a2380] md:px-7">
            <p className="text-sm font-semibold md:text-lg">
              {CHIEN_DICH.moTa}
            </p>
            {giamDen > 0 ? (
              <p className="chu-le-hoi text-3xl leading-tight text-red-600 md:text-5xl">
                Giảm đến {giamDen}%
              </p>
            ) : (
              <p className="chu-le-hoi text-xl leading-tight text-red-600 md:text-3xl">
                {CHIEN_DICH.khiChuaGiam}
              </p>
            )}
          </div>

          <Link
            href={giamDen > 0 ? "/uu-dai" : "#noi-bat"}
            className="nut-sang mt-5 inline-block rounded-full bg-gradient-to-b from-[#ff5a3c] to-[#d90429] px-9 py-3 text-base font-bold text-white shadow-lg transition-[filter] hover:brightness-110 md:text-lg"
          >
            {CHIEN_DICH.nut}
          </Link>
        </div>

        <div className="nhip-nhang mx-auto mt-4 w-full max-w-md md:mt-0 md:max-w-none">
          <img
            src="/trang-chu/le-hoi.webp"
            alt="Các sản phẩm đang bán tại Nhà Thuốc Thiên Hậu"
            width={1200}
            height={600}
            fetchPriority="high"
            className="h-auto w-full"
          />
        </div>
      </div>
    </section>
  );
}
