import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { khongCoQuyen, laAdmin } from "@/lib/nguoi-dung";

export const dynamic = "force-dynamic";

// Số liệu cho trang đầu của Admin
export async function GET() {
  if (!(await laAdmin())) return khongCoQuyen();

  // 0 giờ hôm nay theo giờ Việt Nam
  const vn = new Date(Date.now() + 7 * 3600000);
  const homNay = new Date(
    Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) -
      7 * 3600000,
  );
  const bayNgay = new Date(homNay.getTime() - 6 * 24 * 3600000);
  const dem = { count: "exact" as const, head: true };

  const [don, choXuLy, donThuoc, hetHang, dangGiam, flash, ganDay] =
    await Promise.all([
      supabaseAdmin
        .from("orders")
        .select("created_at, final_price, total_price, payment_status")
        .gte("created_at", bayNgay.toISOString()),
      supabaseAdmin
        .from("orders")
        .select("id", dem)
        .in("payment_status", ["pending", "paid"]),
      supabaseAdmin
        .from("user_prescriptions")
        .select("id", dem)
        .eq("status", "pending"),
      supabaseAdmin
        .from("products")
        .select("id", dem)
        .eq("is_out_of_stock", true),
      supabaseAdmin
        .from("products")
        .select("id", dem)
        .not("old_price", "is", null)
        // Cột này là chữ: để trống hoặc "0" nghĩa là không giảm giá
        .not("old_price", "in", '("","0")'),
      supabaseAdmin
        .from("products")
        .select("id", dem)
        .eq("is_flash_sale", true)
        .gt("flash_sale_end", new Date().toISOString()),
      supabaseAdmin
        .from("orders")
        .select(
          "id, created_at, customer_name, final_price, total_price, payment_status",
        )
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  const hopLe = (don.data || []).filter(
    (d) => !["cancelled", "failed", "returned"].includes(d.payment_status),
  );
  const tien = (ds: typeof hopLe) =>
    ds.reduce((t, d) => t + Number(d.final_price ?? d.total_price ?? 0), 0);
  const trongNgay = hopLe.filter((d) => new Date(d.created_at) >= homNay);

  return NextResponse.json({
    choXuLy: choXuLy.count,
    donThuoc: donThuoc.count,
    hetHang: hetHang.count,
    dangGiam: dangGiam.count,
    flash: flash.count,
    homNay: { don: trongNgay.length, tien: tien(trongNgay) },
    tuan: { don: hopLe.length, tien: tien(hopLe) },
    ganDay: ganDay.data || [],
  });
}
