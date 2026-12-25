"use client";
import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format-price";
import { donViDangBan, giaFlashSale, phanTramGiam } from "@/lib/san-pham";

const LINK_ZALO = "https://zalo.me/0988991837";
const DIEN_THOAI = "0988991837";

// Chỉ truyền các trường cần dùng, không truyền cả cột img
export interface SanPhamMua {
  id: number;
  title: string;
  price: number | string;
  old_price?: number | string | null;
  unit?: string | null;
  sku?: string | null;
  conversion_units?: unknown;
  is_flash_sale?: boolean | null;
  flash_sale_price?: number | string | null;
  flash_sale_start?: string | null;
  flash_sale_end?: string | null;
}

export default function ProductInfoAction({
  product,
  isRx,
  isOutOfStock = false,
}: {
  product: SanPhamMua;
  isRx: boolean;
  isOutOfStock?: boolean;
}) {
  const { addToCart } = useCart();
  const router = useRouter();
  const units = useMemo(() => donViDangBan(product), [product]);
  const [chon, setChon] = useState(units.length - 1);
  const [soLuong, setSoLuong] = useState(1);

  if (isOutOfStock || isRx) {
    return (
      <div className="rounded-xl bg-surface p-4 md:p-5">
        <p className="text-lg font-bold text-brand">
          {isOutOfStock ? "Sản phẩm tạm hết hàng" : "Thuốc kê đơn"}
        </p>
        <p className="mt-1 text-sm leading-6 text-gray-700">
          {isOutOfStock
            ? "Nhắn dược sĩ để được báo khi có hàng hoặc tư vấn loại tương tự."
            : "Thuốc chỉ bán khi có đơn của bác sĩ. Bạn gửi đơn qua Zalo để dược sĩ tư vấn."}
        </p>
        <div className="mt-4 flex gap-3">
          <a
            href={LINK_ZALO}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded-full bg-action py-3 text-center font-semibold text-white hover:bg-action-dark"
          >
            Nhắn Zalo
          </a>
          <a
            href={`tel:${DIEN_THOAI}`}
            className="flex-1 rounded-full border border-action bg-white py-3 text-center font-semibold text-action hover:bg-blue-50"
          >
            Gọi nhà thuốc
          </a>
        </div>
      </div>
    );
  }

  const donVi = units[chon] || units[0];
  const dangFlash = giaFlashSale(product) > 0;
  const gia = donVi.price;
  const giaCu = donVi.old_price;
  const giam = phanTramGiam(donVi);
  const giaLe = units[0].price;
  const tietKiem =
    !donVi.is_base && donVi.quantity > 1 && gia < giaLe * donVi.quantity
      ? giaLe * donVi.quantity - gia
      : 0;

  const themVaoGio = () =>
    addToCart({
      id: product.id,
      title: product.title,
      price: gia,
      unit: donVi.unit_name,
      sku: donVi.sku,
      quantity: soLuong,
    });

  return (
    <div>
      <div className="rounded-xl bg-surface p-4 md:p-5">
        {dangFlash && (
          <p className="mb-1 text-sm font-bold text-red-600">Flash Sale</p>
        )}
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-3xl font-bold text-action md:text-4xl">
            {formatPrice(gia)}đ
          </span>
          <span className="text-gray-600">/ {donVi.unit_name}</span>
          {giam > 0 && (
            <>
              <span className="text-gray-500 line-through">
                {formatPrice(giaCu)}đ
              </span>
              <span className="rounded bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">
                -{giam}%
              </span>
            </>
          )}
        </p>
        {tietKiem > 0 && (
          <p className="mt-2 text-sm font-semibold text-red-600">
            Rẻ hơn {formatPrice(tietKiem)}đ so với mua lẻ từng{" "}
            {units[0].unit_name.toLowerCase()}
          </p>
        )}
      </div>

      {units.length > 1 && (
        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold text-gray-900">
            Chọn đơn vị
          </p>
          <div className="flex flex-wrap gap-2">
            {units.map((dv, i) => (
              <button
                key={`${dv.unit_name}-${i}`}
                type="button"
                aria-pressed={i === chon}
                onClick={() => setChon(i)}
                className={`rounded-lg border px-5 py-2.5 text-sm font-semibold ${
                  i === chon
                    ? "border-action bg-blue-50 text-action"
                    : "border-gray-300 bg-white text-gray-800 hover:border-gray-500"
                }`}
              >
                {dv.unit_name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex items-center gap-4">
        <span className="text-sm font-semibold text-gray-900">Số lượng</span>
        <div className="flex items-center rounded-full border border-gray-300 bg-white">
          <button
            type="button"
            aria-label="Giảm số lượng"
            disabled={soLuong <= 1}
            onClick={() => setSoLuong(Math.max(1, soLuong - 1))}
            className="flex h-11 w-11 items-center justify-center disabled:text-gray-300"
          >
            <Minus size={16} aria-hidden />
          </button>
          <span
            className="w-8 text-center font-semibold tabular-nums"
            aria-live="polite"
          >
            {soLuong}
          </span>
          <button
            type="button"
            aria-label="Tăng số lượng"
            onClick={() => setSoLuong(soLuong + 1)}
            className="flex h-11 w-11 items-center justify-center"
          >
            <Plus size={16} aria-hidden />
          </button>
        </div>
      </div>

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={themVaoGio}
          className="flex-1 rounded-full border border-action bg-white py-3.5 font-semibold text-action hover:bg-blue-50"
        >
          Thêm vào giỏ
        </button>
        <button
          type="button"
          onClick={() => {
            themVaoGio();
            router.push("/checkout");
          }}
          className="flex-1 rounded-full bg-action py-3.5 font-semibold text-white hover:bg-action-dark"
        >
          Mua ngay
        </button>
      </div>
    </div>
  );
}
