import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { tachAnh } from "@/lib/san-pham";

// Trả ảnh sản phẩm thành file ảnh thật để trình duyệt và CDN lưu lại được.
// Ảnh là link  -> chuyển hướng tới link đó.
// Ảnh dạng chữ (data:image/...;base64) -> giải mã rồi trả về.
const LUU_CACHE = {
  "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
  "Netlify-CDN-Cache-Control":
    "public, s-maxage=86400, stale-while-revalidate=604800",
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; so: string }> },
) {
  const { id, so } = await params;
  const thayThe = () =>
    NextResponse.redirect(new URL("/product-placeholder.svg", request.url), 307);

  if (!/^\d+$/.test(id) || !/^\d{1,2}$/.test(so)) return thayThe();

  const { data, error } = await supabase
    .from("products")
    .select("img")
    .eq("id", Number(id))
    .maybeSingle();

  if (error || !data) return thayThe();

  const anh = tachAnh(data.img)[Number(so)];
  if (!anh) return thayThe();

  if (/^https?:\/\//i.test(anh)) {
    return NextResponse.redirect(anh, { status: 307, headers: LUU_CACHE });
  }

  const khop = anh.match(/^data:(image\/(?:png|jpe?g|webp|gif|avif));base64,/i);
  if (!khop) return thayThe();

  const duLieu = Buffer.from(anh.slice(khop[0].length), "base64");
  return new NextResponse(new Uint8Array(duLieu), {
    headers: {
      ...LUU_CACHE,
      "Content-Type": khop[1].toLowerCase(),
      "X-Content-Type-Options": "nosniff",
    },
  });
}
