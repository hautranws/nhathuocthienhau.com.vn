import { NextResponse } from "next/server";

import {
  normalizeVietnamPhone,
} from "@/lib/twilio-auth";
import { ghiPhien, ghiQuyenDatPin } from "@/lib/phien";
import { daQuaGioiHan, themMotLan } from "@/lib/gioi-han";
import { verifyOtpRecord, verifyTwilioVerifyOtp } from "@/lib/twilio-login";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const phone = normalizeVietnamPhone(String(body?.phone ?? ""));
    const otp = String(body?.otp ?? "").trim();
    const resetPin = body?.resetPin === true;

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, error: "Thiếu số điện thoại hoặc mã OTP." },
        { status: 400 },
      );
    }

    if (await daQuaGioiHan("otp", phone, 8)) {
      return NextResponse.json(
        {
          success: false,
          error: "Bạn nhập sai quá nhiều lần. Thử lại sau 15 phút.",
        },
        { status: 429 },
      );
    }

    let result;
    if (process.env.TWILIO_VERIFY_SERVICE_SID) {
      const verification = await verifyTwilioVerifyOtp(phone, otp);
      if (!verification.success) {
        await themMotLan("otp", phone, 15);
        return NextResponse.json(
          { success: false, error: verification.error },
          { status: 400 },
        );
      }
      result = await verifyOtpRecord(phone, otp, true);
    } else {
      result = await verifyOtpRecord(phone, otp);
    }

    if (!result.success) {
      await themMotLan("otp", phone, 15);
      return NextResponse.json(
        { success: false, error: result.message },
        { status: 400 },
      );
    }

    if (!result.session) {
      return NextResponse.json(
        { success: false, error: "Không tạo được phiên đăng nhập sau khi xác minh OTP." },
        { status: 500 },
      );
    }

    const verifiedSession = result.session;

    const response = NextResponse.json({
      success: true,
      phone: verifiedSession.phone,
      isAdmin: result.isAdmin,
      requiresPin: resetPin || !result.hasPin,
      redirectTo: "/",
    });

    if (result.hasPin && !resetPin) ghiPhien(response, verifiedSession);
    else ghiQuyenDatPin(response, verifiedSession.phone);

    return response;
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Lỗi xác thực OTP.";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 },
    );
  }
}
