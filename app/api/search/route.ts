import { supabase } from "@/lib/supabaseClient";
import { COT_DANH_SACH } from "@/lib/san-pham";
import { parsePrice } from "@/lib/format-price";
import { NextRequest, NextResponse } from "next/server";
import {
  buildSearchOrFilter,
  sortSearchResults,
} from "@/lib/search-relevance";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q") || "";
    const category = searchParams.get("category");
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");

    let supabaseQuery = supabase.from("products").select(COT_DANH_SACH);

    // Lấy các ứng viên có ít nhất một từ khóa, sau đó xếp hạng theo độ liên quan.
    if (query) {
      supabaseQuery = supabaseQuery.or(buildSearchOrFilter(query));
    }

    // Lọc theo danh mục
    if (category && category !== "Tất cả") {
      supabaseQuery = supabaseQuery.eq("category", category);
    }

    const { data, error } = await supabaseQuery.limit(500);

    if (error) {
      console.error("Search API error:", error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Cột price lưu dạng chữ nên phải lọc giá ở đây, không lọc trong database được
    const min = parsePrice(minPrice);
    const max = parsePrice(maxPrice);
    const theoGia = ((data || []) as any[]).filter((p) => {
      const gia = parsePrice(p.price);
      return gia >= min && (max <= 0 || gia <= max);
    });

    return NextResponse.json({
      products: sortSearchResults(theoGia, query).slice(0, 100),
    });
  } catch (err: any) {
    console.error("Search API exception:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
