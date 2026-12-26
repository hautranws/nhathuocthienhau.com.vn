import type { Metadata } from "next";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { formatPrice } from "@/lib/format-price";
import { MA_DON_DAU } from "@/lib/ma-don-dau";
import NutNhanMa from "./NutNhanMa";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Ưu đãi đơn online đầu tiên | Nhà Thuốc Thiên Hậu",
};

// Trang dành cho khách quét mã QR tại quầy
export default async function KhachMoi() {
  const { data: ma } = await supabaseAdmin
    .from("coupons")
    .select(
      "discount_value, min_order_value, usage_limit, used_count, expiry_date, is_active",
    )
    .eq("code", MA_DON_DAU)
    .maybeSingle();
  const conDung =
    ma?.is_active &&
    !(ma.usage_limit > 0 && ma.used_count >= ma.usage_limit) &&
    !(ma.expiry_date && new Date(ma.expiry_date) < new Date());

  return (
    <main className="container mx-auto min-h-[70vh] max-w-2xl px-4 py-10 text-gray-900 md:py-16">
      {conDung ? (
        <>
          <h1 className="text-3xl font-bold text-brand md:text-4xl">
            Giảm {formatPrice(ma.discount_value)}đ cho đơn online đầu tiên
          </h1>
          <p className="mt-4 text-lg">
            Đặt trên web từ {formatPrice(ma.min_order_value)}đ, Nhà thuốc Thiên
            Hậu giao tận nơi hoặc soạn sẵn để bạn ghé lấy.
          </p>
          <div className="my-8 rounded-2xl bg-nen p-6">
            <p>Mã của bạn</p>
            <p className="mb-5 mt-1 text-3xl font-bold tracking-wide text-brand">
              {MA_DON_DAU}
            </p>
            <NutNhanMa />
          </div>
          <ul className="list-disc space-y-2 pl-5">
            <li>Mã tự áp dụng khi bạn thanh toán trên máy này.</li>
            <li>Mỗi số điện thoại dùng một lần, cho đơn đầu tiên trên web.</li>
            <li>Miễn phí giao hàng cho đơn từ 99.000đ.</li>
            {ma.expiry_date && (
              <li>
                Dùng đến hết ngày{" "}
                {new Date(ma.expiry_date).toLocaleDateString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                })}
                .
              </li>
            )}
          </ul>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold text-brand">
            Ưu đãi này đã kết thúc
          </h1>
          <p className="mt-4">
            Bạn vẫn đặt hàng trên web như thường, đơn từ 99.000đ được miễn phí
            giao hàng.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-action px-6 font-bold text-white hover:bg-action-dark"
          >
            Xem sản phẩm
          </Link>
        </>
      )}
    </main>
  );
}
