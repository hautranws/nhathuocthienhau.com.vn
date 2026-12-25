import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

// PayOS ký dữ liệu bằng "Checksum key". Không kiểm chữ ký thì ai cũng có thể
// báo khống là đơn đã thanh toán.
function dungChuKy(data: Record<string, unknown>, chuKy: unknown) {
  const khoa = process.env.PAYOS_CHECKSUM_KEY;
  if (!khoa || typeof chuKy !== "string") return false;
  const chuoi = Object.keys(data)
    .sort()
    .map((k) => {
      const v = data[k];
      if (v === null || v === undefined) return `${k}=`;
      return `${k}=${typeof v === "object" ? JSON.stringify(v) : v}`;
    })
    .join("&");
  const dung = createHmac("sha256", khoa).update(chuoi).digest();
  const nhan = Buffer.from(chuKy, "hex");
  return nhan.length === dung.length && timingSafeEqual(nhan, dung);
}

export async function POST(req: Request) {
  try {
    const { data, success, signature } = await req.json();
    if (!data || typeof data !== "object" || !dungChuKy(data, signature)) {
      return NextResponse.json(
        { success: false, message: "Chữ ký không hợp lệ" },
        { status: 401 },
      );
    }

    if (success === true) {
      const { error } = await supabaseAdmin
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("id", data.orderCode);
      if (error) throw error;
    }
    return NextResponse.json({ success: true, message: "Webhook received" });
  } catch (error) {
    console.error("Lỗi webhook PayOS:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi máy chủ" },
      { status: 500 },
    );
  }
}
