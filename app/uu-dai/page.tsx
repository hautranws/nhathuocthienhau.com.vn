import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import ProductList from "@/components/ProductList";
import { layUuDai } from "@/lib/uu-dai";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ưu đãi | Nhà Thuốc Thiên Hậu" };

export default async function TrangUuDai() {
  const { dangGiam } = await layUuDai().catch((e) => {
    console.error("Lỗi lấy ưu đãi:", e);
    return { dangGiam: [] };
  });

  return (
    <main className="container mx-auto min-h-[70vh] px-3 pb-4 pt-5 md:px-4">
      <h1 className="text-2xl font-bold text-brand md:text-3xl">
        Sản phẩm đang giảm giá
      </h1>
      <div className="mt-5">
        {dangGiam.length > 0 ? (
          <ProductList sanPham={dangGiam} locDanhMuc />
        ) : (
          <div className="rounded-xl bg-white px-4 py-16 text-center">
            <p className="font-semibold text-gray-900">
              Hiện chưa có sản phẩm giảm giá
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-full bg-action px-6 py-2.5 text-sm font-semibold text-white hover:bg-action-dark"
            >
              Về trang chủ
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
