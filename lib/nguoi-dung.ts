import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { docPhien } from "@/lib/phien";

// Xác định người đang gọi, CHỈ tin vào cookie đã kiểm chữ ký.
// Không bao giờ lấy mã người dùng do trình duyệt gửi lên.

export interface NguoiDung {
  id: string;
  phone: string | null;
  quaSdt: boolean;
}

async function taiKhoanEmail() {
  const kho = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => kho.getAll(), setAll: () => {} } },
  );
  // getUser hỏi lại Supabase nên không giả được, khác với getSession
  const { data } = await supabase.auth.getUser();
  return data.user;
}

export async function nguoiDungHienTai(): Promise<NguoiDung | null> {
  const phien = docPhien(await cookies());
  if (phien) return { id: phien.userId, phone: phien.phone, quaSdt: true };
  const user = await taiKhoanEmail();
  return user
    ? { id: user.id, phone: user.phone || null, quaSdt: false }
    : null;
}

export async function laAdmin() {
  const user = await taiKhoanEmail();
  if (!user) return false;
  const { data, error } = await supabaseAdmin
    .from("admin_users")
    .select("id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (error) console.error("Lỗi kiểm tra admin:", error.message);
  return !!data;
}

export const chuaDangNhap = () =>
  NextResponse.json({ error: "Bạn cần đăng nhập." }, { status: 401 });
export const khongCoQuyen = () =>
  NextResponse.json(
    { error: "Bạn không có quyền thực hiện thao tác này." },
    { status: 403 },
  );
