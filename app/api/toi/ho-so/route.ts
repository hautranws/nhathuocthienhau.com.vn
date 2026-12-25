import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { chuaDangNhap, nguoiDungHienTai } from "@/lib/nguoi-dung";

export async function POST(req: Request) {
  const toi = await nguoiDungHienTai();
  if (!toi) return chuaDangNhap();
  const b = await req.json().catch(() => ({}));
  const ten = String(b.full_name ?? "").trim().slice(0, 120);

  // Chỉ nhận 3 trường này, không cho đổi trường khác của tài khoản
  const { error } = await supabaseAdmin.auth.admin.updateUserById(toi.id, {
    user_metadata: {
      full_name: ten,
      gender: b.gender === "Nữ" ? "Nữ" : "Nam",
      dob: /^\d{4}-\d{2}-\d{2}$/.test(b.dob) ? b.dob : "",
    },
  });
  if (error) {
    return NextResponse.json(
      { error: "Chưa lưu được thông tin." },
      { status: 500 },
    );
  }
  if (ten && toi.quaSdt && toi.phone) {
    await supabaseAdmin
      .from("twilio_phone_users")
      .update({ display_name: ten })
      .eq("phone", toi.phone);
  }
  return NextResponse.json({ success: true });
}
