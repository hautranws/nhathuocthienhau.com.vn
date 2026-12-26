import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { nguoiDungHienTai, type NguoiDung } from "@/lib/nguoi-dung";
import { MA_DON_DAU, type QuaDonDau } from "@/lib/ma-don-dau";

// CHỈ dùng ở máy chủ.

const cachViet = (sdt: string) => {
  const so = sdt.replace(/\D/g, "").replace(/^(84|0)+/, "");
  return so ? [`0${so}`, `84${so}`, `+84${so}`] : [];
};

// Người này (hoặc các số điện thoại này) đã có đơn trên web chưa, không tính đơn hủy
export async function daTungDat(nguoi: NguoiDung, ...sdt: string[]) {
  const donHopLe = () =>
    supabaseAdmin
      .from("orders")
      .select("id")
      .not("payment_status", "in", '("cancelled","failed")')
      .limit(1);
  const kq = await Promise.all([
    donHopLe().eq("user_id", nguoi.id),
    donHopLe().in("phone", [nguoi.phone || "", ...sdt].flatMap(cachViet)),
  ]);
  const loi = kq.find((k) => k.error)?.error;
  if (loi) throw loi;
  return kq.some((k) => k.data?.length);
}

export async function xemQuaDonDau(): Promise<QuaDonDau> {
  const { data: ma } = await supabaseAdmin
    .from("coupons")
    .select(
      "discount_value, min_order_value, usage_limit, used_count, expiry_date, is_active",
    )
    .eq("code", MA_DON_DAU)
    .maybeSingle();
  if (
    !ma?.is_active ||
    (ma.usage_limit > 0 && ma.used_count >= ma.usage_limit) ||
    (ma.expiry_date && new Date(ma.expiry_date) < new Date())
  )
    return { trangThai: "het" };

  const nguoi = await nguoiDungHienTai();
  if (nguoi && !nguoi.quaSdt) return { trangThai: "khong-xet" };
  return {
    trangThai: !nguoi
      ? "chua-dang-nhap"
      : (await daTungDat(nguoi))
        ? "da-dat"
        : "duoc-nhan",
    giam: Number(ma.discount_value),
    toiThieu: Number(ma.min_order_value || 0),
  };
}
