"use client";
import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { COT_DANH_SACH } from "@/lib/san-pham";
import ProductRow from "@/components/ProductRow";
import type { SanPhamThe } from "@/components/ProductCard";

export default function SuggestedProductsCart() {
  const [products, setProducts] = useState<SanPhamThe[]>([]);

  useEffect(() => {
    supabase
      .from("products")
      .select(COT_DANH_SACH)
      .eq("is_suggested", true)
      .limit(10)
      .then(({ data }) =>
        setProducts(
          ((data || []) as unknown as SanPhamThe[]).filter(
            (p) => !p.is_out_of_stock && !p.is_prescription,
          ),
        ),
      );
  }, []);

  if (products.length === 0) return null;

  return (
    <div className="mt-8">
      <ProductRow tieuDe="Sản phẩm thường mua kèm" sanPham={products} />
    </div>
  );
}
