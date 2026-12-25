import { NextResponse } from "next/server";

import {
  normalizeVietnamPhone,
} from "@/lib/twilio-auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isValidPin, verifyPin } from "@/lib/twilio-pin";
import { ghiPhien } from "@/lib/phien";
import { daQuaGioiHan, diaChiMang, themMotLan, xoaDem } from "@/lib/gioi-han";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const phone = normalizeVietnamPhone(String(body?.phone ?? ""));
    const pin = String(body?.pin ?? "").trim();

    if (!phone || !isValidPin(pin)) {
      return NextResponse.json(
        { success: false, error: "Số điện thoại hoặc mã PIN không hợp lệ." },
        { status: 400 },
      );
    }

    // Sai 5 lần thì khóa 15 phút, tính riêng theo số điện thoại và theo mạng
    const mang = diaChiMang(request);
    if (
      (await daQuaGioiHan("pin", phone, 5)) ||
      (await daQuaGioiHan("pinmang", mang, 20))
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Bạn nhập sai quá nhiều lần. Thử lại sau 15 phút.",
        },
        { status: 429 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("twilio_phone_users")
      .select("auth_user_id, display_name, pin_hash")
      .eq("phone", phone)
      .maybeSingle();

    if (error) throw error;

    if (!data?.pin_hash || !verifyPin(pin, data.pin_hash)) {
      await themMotLan("pin", phone, 15);
      await themMotLan("pinmang", mang, 15);
      return NextResponse.json(
        { success: false, error: "Mã PIN không đúng." },
        { status: 401 },
      );
    }

    await xoaDem("pin", phone);

    const session = {
      phone,
      userId: data.auth_user_id,
      createdAt: new Date().toISOString(),
      displayName: data.display_name ?? phone,
      provider: "twilio-sms" as const,
    };

    const response = NextResponse.json({
      success: true,
      redirectTo: "/",
    });

    ghiPhien(response, session);

    return response;
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Không thể đăng nhập bằng mã PIN.",
      },
      { status: 500 },
    );
  }
}
