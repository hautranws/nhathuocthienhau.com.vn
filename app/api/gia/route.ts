import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { bangGia } from "@/lib/san-pham";

export const dynamic = "force-dynamic";

// Giá hiện tại của các sản phẩm trong giỏ: /api/gia?ids=1,2,3
export async function GET(request: NextRequest) {
  const ids = (request.nextUrl.searchParams.get("ids") || "")
    .split(",")
    .filter((s) => /^\d+$/.test(s))
    .map(Number)
    .slice(0, 100);
  if (ids.length === 0) return NextResponse.json({ products: [] });

  const { data, error } = await supabase
    .from("products")
    .select(
      "id, unit, price, old_price, sku, conversion_units, is_out_of_stock, is_flash_sale, flash_sale_price, flash_sale_start, flash_sale_end",
    )
    .in("id", ids);

  if (error) {
    return NextResponse.json({ error: "Không lấy được giá." }, { status: 500 });
  }

  return NextResponse.json({
    products: (data || []).map((p) => ({
      id: Number(p.id),
      het_hang: p.is_out_of_stock === true,
      gia: bangGia(p),
    })),
  });
}
