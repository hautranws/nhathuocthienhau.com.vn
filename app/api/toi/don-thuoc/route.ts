import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { chuaDangNhap, nguoiDungHienTai } from "@/lib/nguoi-dung";
import { KHO_DON_THUOC, kemLinkAnh } from "@/lib/don-thuoc";

export const dynamic = "force-dynamic";

const DUOI: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};
const loi = (thongBao: string, status = 400) =>
  NextResponse.json({ error: thongBao }, { status });

export async function GET() {
  const toi = await nguoiDungHienTai();
  if (!toi) return chuaDangNhap();
  const { data, error } = await supabaseAdmin
    .from("user_prescriptions")
    .select(
      "id, title, created_at, status, image_url, note, pharmacist_note, products_suggested",
    )
    .eq("user_id", toi.id)
    .order("created_at", { ascending: false });
  if (error) return loi("Chưa lấy được đơn thuốc.", 500);
  return NextResponse.json({ donThuoc: await kemLinkAnh(data || []) });
}

export async function POST(req: Request) {
  const toi = await nguoiDungHienTai();
  if (!toi) return chuaDangNhap();
  const form = await req.formData().catch(() => null);
  const anh = form?.get("anh");
  if (!(anh instanceof File) || !DUOI[anh.type]) {
    return loi("Vui lòng chọn ảnh đơn thuốc (JPG, PNG hoặc WEBP).");
  }
  if (anh.size > 4 * 1024 * 1024) {
    return loi("Ảnh lớn quá 4 MB, bạn chụp lại hoặc chọn ảnh nhỏ hơn nhé.");
  }

  const ten = `${toi.id}/${randomUUID()}.${DUOI[anh.type]}`;
  const { error: loiAnh } = await supabaseAdmin.storage
    .from(KHO_DON_THUOC)
    .upload(ten, anh, { contentType: anh.type });
  if (loiAnh) {
    console.error("Lỗi lưu ảnh đơn thuốc:", loiAnh.message);
    return loi("Chưa tải được ảnh lên, bạn thử lại nhé.", 500);
  }

  const { error } = await supabaseAdmin.from("user_prescriptions").insert({
    user_id: toi.id,
    title: `Đơn thuốc ${new Date().toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`,
    image_url: ten,
    note: String(form?.get("ghiChu") || "").slice(0, 1000),
    status: "pending",
  });
  if (error) {
    await supabaseAdmin.storage.from(KHO_DON_THUOC).remove([ten]);
    return loi("Chưa gửi được đơn thuốc, bạn thử lại nhé.", 500);
  }
  return NextResponse.json({ success: true });
}
