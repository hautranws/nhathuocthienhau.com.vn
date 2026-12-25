import { NextResponse } from "next/server";

import {
  generateOtpCode,
  sendTwilioLoginOtp,
  sendTwilioVerifyOtp,
  upsertOtpRecord,
} from "@/lib/twilio-login";
import { daQuaGioiHan, diaChiMang, themMotLan } from "@/lib/gioi-han";
import { normalizeVietnamPhone } from "@/lib/twilio-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const phone = normalizeVietnamPhone(String(body?.phone ?? ""));

    if (!phone) {
      return NextResponse.json(
        { success: false, error: "Vui lòng nhập số điện thoại." },
        { status: 400 },
      );
    }

    // Mỗi SMS tốn tiền: tối đa 3 lần mỗi 15 phút cho một số, 10 lần cho một mạng
    const mang = diaChiMang(request);
    if (
      (await daQuaGioiHan("sms", phone, 3)) ||
      (await daQuaGioiHan("smsmang", mang, 10))
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Bạn đã nhận nhiều mã liên tiếp. Thử lại sau 15 phút.",
        },
        { status: 429 },
      );
    }
    await themMotLan("sms", phone, 15);
    await themMotLan("smsmang", mang, 15);

    const delivery = process.env.TWILIO_VERIFY_SERVICE_SID
      ? await sendTwilioVerifyOtp(phone)
      : await (async () => {
          const otp = generateOtpCode();
          await upsertOtpRecord(phone, otp);
          return sendTwilioLoginOtp(phone, otp);
        })();

    if (!delivery.success) {
      return NextResponse.json(
        {
          success: false,
          error: delivery.error || "Không gửi được mã OTP qua Twilio.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Đã gửi mã OTP qua Twilio.",
    });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : "Lỗi không xác định khi gửi OTP.";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 },
    );
  }
}
