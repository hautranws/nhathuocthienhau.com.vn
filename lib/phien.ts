import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";
import { TWILIO_SESSION_COOKIE, type TwilioLoginSession } from "@/lib/twilio-auth";

// Phiên đăng nhập bằng số điện thoại, có chữ ký để không ai tự tạo được.
// CHỈ dùng ở máy chủ.
//
// Khóa ký lấy từ SESSION_SECRET nếu có, không thì suy ra từ khóa service role
// (khóa này chỉ máy chủ biết). Đổi khóa thì mọi người phải đăng nhập lại.

const HAN_NGAY = 30;
const COOKIE_DAT_PIN = "th_pin_setup_phone";

function khoa() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const goc = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!goc) throw new Error("Thiếu SUPABASE_SERVICE_ROLE_KEY");
  return createHmac("sha256", goc).update("phien-dang-nhap-v1").digest("hex");
}

const chuKy = (muc: string, noiDung: string) =>
  createHmac("sha256", khoa()).update(`${muc}.${noiDung}`).digest();

function dongGoi(muc: string, duLieu: object, songGiay: number) {
  const noiDung = Buffer.from(
    JSON.stringify({ ...duLieu, het: Date.now() + songGiay * 1000 }),
  ).toString("base64url");
  return `${noiDung}.${chuKy(muc, noiDung).toString("base64url")}`;
}

function moGoi<T>(muc: string, token: string | null | undefined): T | null {
  const [noiDung, ky, thua] = (token || "").split(".");
  if (!noiDung || !ky || thua !== undefined) return null;
  const dung = chuKy(muc, noiDung);
  const nhan = Buffer.from(ky, "base64url");
  if (nhan.length !== dung.length || !timingSafeEqual(nhan, dung)) return null;
  try {
    const d = JSON.parse(Buffer.from(noiDung, "base64url").toString());
    return typeof d.het === "number" && d.het > Date.now() ? (d as T) : null;
  } catch {
    return null;
  }
}

const thuocTinh = (maxAge: number) => ({
  httpOnly: true, // JavaScript trên trang không đọc được
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

type Kho = { get(ten: string): { value: string } | undefined };

export function docPhien(cookies: Kho) {
  return moGoi<TwilioLoginSession>(
    "phien",
    cookies.get(TWILIO_SESSION_COOKIE)?.value,
  );
}

export function ghiPhien(res: NextResponse, phien: TwilioLoginSession) {
  const giay = HAN_NGAY * 24 * 3600;
  res.cookies.set(
    TWILIO_SESSION_COOKIE,
    dongGoi("phien", phien, giay),
    thuocTinh(giay),
  );
}

export function xoaPhien(res: NextResponse) {
  res.cookies.set(TWILIO_SESSION_COOKIE, "", thuocTinh(0));
}

// Giấy phép đặt mã PIN, chỉ cấp sau khi nhập đúng OTP, sống 10 phút
export function docQuyenDatPin(cookies: Kho) {
  return (
    moGoi<{ phone: string }>("dat-pin", cookies.get(COOKIE_DAT_PIN)?.value)
      ?.phone || null
  );
}

export function ghiQuyenDatPin(res: NextResponse, phone: string) {
  res.cookies.set(
    COOKIE_DAT_PIN,
    dongGoi("dat-pin", { phone }, 600),
    thuocTinh(600),
  );
}

export function xoaQuyenDatPin(res: NextResponse) {
  res.cookies.set(COOKIE_DAT_PIN, "", thuocTinh(0));
}
