import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { COT_DANH_SACH, mucGiam } from "@/lib/san-pham";
import type { SanPhamThe } from "@/components/ProductCard";

// Mọi sản phẩm đang giảm giá hoặc có lịch flash sale (đặt ở Admin > Flash Sale).
// Chỉ chạy ở máy chủ.
export async function layUuDai() {
  const [giam, flash] = await Promise.all([
    supabaseAdmin
      .from("products")
      .select(COT_DANH_SACH)
      .not("old_price", "is", null)
      .neq("old_price", 0)
      .limit(1000),
    supabaseAdmin
      .from("products")
      .select(COT_DANH_SACH)
      .eq("is_flash_sale", true)
      .limit(200),
  ]);
  const loi = giam.error || flash.error;
  if (loi) throw new Error(loi.message);

  const banDuoc = (p: SanPhamThe) => !p.is_out_of_stock && !p.is_prescription;
  const dsFlash = ((flash.data || []) as unknown as SanPhamThe[])
    .filter(banDuoc)
    .filter((p) => new Date(p.flash_sale_end || "").getTime() > Date.now());
  const theoMa = new Map<number, SanPhamThe>();
  for (const p of [
    ...dsFlash,
    ...((giam.data || []) as unknown as SanPhamThe[]).filter(banDuoc),
  ]) {
    if (mucGiam(p) > 0) theoMa.set(Number(p.id), p);
  }
  return {
    flash: dsFlash,
    dangGiam: [...theoMa.values()].sort((a, b) => mucGiam(b) - mucGiam(a)),
  };
}
