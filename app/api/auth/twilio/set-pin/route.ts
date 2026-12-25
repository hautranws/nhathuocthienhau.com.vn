import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import {
  normalizeVietnamPhone,
} from "@/lib/twilio-auth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { docQuyenDatPin, ghiPhien, xoaQuyenDatPin } from "@/lib/phien";
import { hashPin, isValidPin } from "@/lib/twilio-pin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const setupPhone = docQuyenDatPin(await cookies());
    const phone = normalizeVietnamPhone(String(setupPhone ?? ""));
    const pin = String(body?.pin ?? "").trim();

    if (!setupPhone) {
      return NextResponse.json(
        {
          success: false,
          error: "Phiên xác minh đã hết hạn. Vui lòng nhận lại mã OTP.",
        },
        { status: 401 },
      );
    }

    if (!phone || !isValidPin(pin)) {
      return NextResponse.json(
        { success: false, error: "Mã PIN phải gồm đúng 6 chữ số." },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("twilio_phone_users")
      .select("auth_user_id, display_name")
      .eq("phone", phone)
      .maybeSingle();

    if (error) throw error;
    if (!data?.auth_user_id) {
      return NextResponse.json(
        { success: false, error: "Không tìm thấy tài khoản sau khi xác minh OTP." },
        { status: 404 },
      );
    }

    const { error: updateError } = await supabaseAdmin
      .from("twilio_phone_users")
      .update({ pin_hash: hashPin(pin), updated_at: new Date().toISOString() })
      .eq("phone", phone);

    if (updateError) throw updateError;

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
    xoaQuyenDatPin(response);

    return response;
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Không thể lưu mã PIN.",
      },
      { status: 500 },
    );
  }
}
