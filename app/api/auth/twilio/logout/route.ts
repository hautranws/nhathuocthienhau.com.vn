import { NextResponse } from "next/server";
import { xoaPhien } from "@/lib/phien";

export const runtime = "nodejs";

export async function POST() {
  const response = NextResponse.json({ success: true });
  xoaPhien(response);
  return response;
}
