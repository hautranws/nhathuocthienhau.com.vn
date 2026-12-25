import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { chuaDangNhap, nguoiDungHienTai } from "@/lib/nguoi-dung";

export const dynamic = "force-dynamic";

const chu = (v: unknown, dai: number) => String(v ?? "").trim().slice(0, dai);
const loi = (thongBao: string, status = 400) =>
  NextResponse.json({ error: thongBao }, { status });
const bang = () => supabaseAdmin.from("user_addresses");

export async function GET() {
  const toi = await nguoiDungHienTai();
  if (!toi) return chuaDangNhap();
  const { data, error } = await bang()
    .select("id, name, phone, full_address, is_default")
    .eq("user_id", toi.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) return loi("Chưa lấy được địa chỉ.", 500);
  return NextResponse.json({ diaChi: data });
}

// Có id thì sửa, không có id thì thêm mới. Luôn kèm user_id của người đang gọi.
export async function POST(req: Request) {
  const toi = await nguoiDungHienTai();
  if (!toi) return chuaDangNhap();
  const b = await req.json().catch(() => ({}));
  const dong = {
    name: chu(b.name, 120),
    phone: chu(b.phone, 20),
    full_address: chu(b.full_address, 400),
  };
  if (!dong.name || !dong.phone || !dong.full_address) {
    return loi("Vui lòng điền đủ tên, số điện thoại và địa chỉ.");
  }

  if (b.id) {
    const { data, error } = await bang()
      .update(dong)
      .eq("id", b.id)
      .eq("user_id", toi.id)
      .select("id");
    if (error) return loi("Chưa lưu được địa chỉ.", 500);
    if (!data?.length) return loi("Không tìm thấy địa chỉ này.", 404);
    return NextResponse.json({ success: true });
  }

  const { count } = await bang()
    .select("id", { count: "exact", head: true })
    .eq("user_id", toi.id);
  if ((count || 0) >= 20) return loi("Bạn đã lưu tối đa 20 địa chỉ.");
  const { error } = await bang().insert({
    ...dong,
    user_id: toi.id,
    is_default: !count,
  });
  if (error) return loi("Chưa lưu được địa chỉ.", 500);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const toi = await nguoiDungHienTai();
  if (!toi) return chuaDangNhap();
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^\d+$/.test(id)) return loi("Thiếu mã địa chỉ.");
  const { error } = await bang().delete().eq("id", id).eq("user_id", toi.id);
  if (error) return loi("Chưa xóa được địa chỉ.", 500);
  return NextResponse.json({ success: true });
}
