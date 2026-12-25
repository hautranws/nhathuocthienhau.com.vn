import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Giới hạn số lần thử, để không ai dò được mã PIN hay bắt gửi SMS liên tục.
// Dùng nhờ bảng twilio_login_otps (có sẵn cột attempts và expires_at),
// khóa bắt đầu bằng chữ x nên không trùng số điện thoại nào.

// Cột phone dài tối đa 20 ký tự
const khoaDem = (loai: string, ai: string) =>
  `x${createHash("sha256").update(`${loai}:${ai}`).digest("hex").slice(0, 19)}`;

async function doc(khoa: string) {
  const { data, error } = await supabaseAdmin
    .from("twilio_login_otps")
    .select("attempts, expires_at")
    .eq("phone", khoa)
    .maybeSingle();
  if (error) throw error;
  if (!data || new Date(data.expires_at).getTime() <= Date.now()) return null;
  return data;
}

export async function daQuaGioiHan(loai: string, ai: string, toiDa: number) {
  const dong = await doc(khoaDem(loai, ai));
  return !!dong && Number(dong.attempts) >= toiDa;
}

export async function themMotLan(loai: string, ai: string, phut: number) {
  const khoa = khoaDem(loai, ai);
  const dong = await doc(khoa);
  const { error } = await supabaseAdmin.from("twilio_login_otps").upsert(
    {
      phone: khoa,
      otp_hash: "-",
      attempts: Number(dong?.attempts ?? 0) + 1,
      expires_at:
        dong?.expires_at ?? new Date(Date.now() + phut * 60000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "phone" },
  );
  if (error) throw error;
}

export async function xoaDem(loai: string, ai: string) {
  await supabaseAdmin
    .from("twilio_login_otps")
    .delete()
    .eq("phone", khoaDem(loai, ai));
}

export const diaChiMang = (req: Request) =>
  req.headers.get("x-nf-client-connection-ip") ||
  req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
  "khong-ro";
