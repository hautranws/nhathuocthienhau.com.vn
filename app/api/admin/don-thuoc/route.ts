import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { khongCoQuyen, laAdmin } from "@/lib/nguoi-dung";
import { kemLinkAnh } from "@/lib/don-thuoc";

export const dynamic = "force-dynamic";
const TRANG_THAI = ["pending", "consulted", "unreachable", "cancelled"];

export async function GET() {
  if (!(await laAdmin())) return khongCoQuyen();
  const { data, error } = await supabaseAdmin
    .from("user_prescriptions")
    .select(
      "id, user_id, title, created_at, status, image_url, note, pharmacist_note",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const { data: khach } = await supabaseAdmin
    .from("twilio_phone_users")
    .select("auth_user_id, phone, display_name")
    .in("auth_user_id", [...new Set((data || []).map((d) => d.user_id))]);
  const theoMa = new Map((khach || []).map((k) => [k.auth_user_id, k]));
  return NextResponse.json({
    donThuoc: (await kemLinkAnh(data || [])).map((d) => ({
      ...d,
      khach: theoMa.get(d.user_id) || null,
    })),
  });
}

export async function POST(req: Request) {
  if (!(await laAdmin())) return khongCoQuyen();
  const b = await req.json().catch(() => ({}));
  if (!b.id || !TRANG_THAI.includes(b.status)) {
    return NextResponse.json(
      { error: "Dữ liệu không hợp lệ." },
      { status: 400 },
    );
  }
  const { error } = await supabaseAdmin
    .from("user_prescriptions")
    .update({
      status: b.status,
      pharmacist_note: String(b.pharmacist_note ?? "").slice(0, 2000),
    })
    .eq("id", b.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
