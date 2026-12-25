import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { chuaDangNhap, nguoiDungHienTai } from "@/lib/nguoi-dung";
import { formatVietnamPhone } from "@/lib/twilio-auth";

export const dynamic = "force-dynamic";

// Đơn hàng của chính người đang đăng nhập
export async function GET() {
  const toi = await nguoiDungHienTai();
  if (!toi) return chuaDangNhap();

  const cot =
    "id, created_at, customer_name, phone, address, total_price, final_price, discount_amount, payment_method, payment_status, note, order_items(product_name, quantity, price)";
  const truyVan = [
    supabaseAdmin.from("orders").select(cot).eq("user_id", toi.id),
  ];
  // Số điện thoại đã xác minh bằng OTP thì thấy cả đơn đặt lúc chưa đăng nhập
  if (toi.quaSdt && toi.phone) {
    truyVan.push(
      supabaseAdmin
        .from("orders")
        .select(cot)
        .in("phone", [
          toi.phone,
          `+${toi.phone}`,
          formatVietnamPhone(toi.phone),
        ]),
    );
  }
  const ketQua = await Promise.all(truyVan);
  const loi = ketQua.find((k) => k.error)?.error;
  if (loi) {
    console.error("Lỗi lấy đơn hàng:", loi.message);
    return NextResponse.json(
      { error: "Chưa lấy được đơn hàng." },
      { status: 500 },
    );
  }
  const theoMa = new Map(
    ketQua.flatMap((k) => k.data || []).map((d) => [d.id, d]),
  );
  return NextResponse.json({
    don: [...theoMa.values()].sort((a, b) =>
      String(b.created_at).localeCompare(String(a.created_at)),
    ),
  });
}
