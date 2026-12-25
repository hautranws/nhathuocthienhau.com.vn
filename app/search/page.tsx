import React from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import ProductList from "@/components/ProductList";
import type { SanPhamThe } from "@/components/ProductCard";
import { COT_DANH_SACH } from "@/lib/san-pham";
import { LIEN_HE } from "@/constants/trang-chu";
import { buildSearchOrFilter, sortSearchResults } from "@/lib/search-relevance";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { q } = await searchParams;
  const query = (q || "").toString().trim();

  let sanPham: SanPhamThe[] = [];
  let loi = false;
  if (query) {
    const { data, error } = await supabase
      .from("products")
      .select(COT_DANH_SACH)
      .or(buildSearchOrFilter(query))
      .limit(500);
    if (error) {
      console.error("Lỗi tìm kiếm:", error.message);
      loi = true;
    }
    sanPham = sortSearchResults((data || []) as any[], query).slice(
      0,
      200,
    ) as SanPhamThe[];
  }

  return (
    <main className="container mx-auto min-h-[70vh] px-3 pb-4 pt-5 md:px-4">
      <h1 className="text-xl font-bold text-brand md:text-2xl">
        {query ? (
          <>Kết quả tìm kiếm cho &quot;{query}&quot;</>
        ) : (
          "Tìm sản phẩm"
        )}
      </h1>

      <div className="mt-5">
        {sanPham.length > 0 ? (
          <ProductList key={query} sanPham={sanPham} locDanhMuc />
        ) : (
          <div className="rounded-xl bg-white px-4 py-16 text-center">
            <p className="font-semibold text-gray-900">
              {!query
                ? "Nhập tên thuốc hoặc sản phẩm vào ô tìm kiếm phía trên"
                : loi
                  ? "Chưa tìm được, bạn thử tải lại trang"
                  : "Không tìm thấy sản phẩm phù hợp"}
            </p>
            {query && !loi && (
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">
                Thử gõ ngắn hơn, hoặc nhắn Zalo để dược sĩ tìm giúp tại nhà
                thuốc.
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a
                href={LIEN_HE.zalo}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-action px-6 py-2.5 text-sm font-semibold text-white hover:bg-action-dark"
              >
                Hỏi dược sĩ
              </a>
              <Link
                href="/"
                className="rounded-full border border-gray-300 px-6 py-2.5 text-sm font-semibold text-gray-900 hover:bg-gray-50"
              >
                Về trang chủ
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
