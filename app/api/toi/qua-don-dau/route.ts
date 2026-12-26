import { NextResponse } from "next/server";
import { xemQuaDonDau } from "@/lib/qua-don-dau";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await xemQuaDonDau());
  } catch (e) {
    console.error("Lỗi xem quà đơn đầu:", e);
    return NextResponse.json({ trangThai: "het" });
  }
}
