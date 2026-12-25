import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { docPhien } from "@/lib/phien";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getTwilioUserFromSession } from "@/lib/twilio-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const phien = docPhien(await cookies());
  if (!phien) return NextResponse.json({ user: null });

  const user = getTwilioUserFromSession(phien);
  // Lấy thêm họ tên, giới tính, ngày sinh đã lưu
  const them = await supabaseAdmin.auth.admin
    .getUserById(phien.userId)
    .then(({ data }) => data.user?.user_metadata)
    .catch(() => undefined);
  return NextResponse.json({
    user: {
      ...user,
      user_metadata: { ...user.user_metadata, ...them },
    },
  });
}
