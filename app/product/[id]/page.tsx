import React, { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import ProductGallery from "@/components/ProductGallery";
import ProductSpecs from "@/components/ProductSpecs";
import ProductInfoAction from "@/components/ProductInfoAction";
import ProductRow from "@/components/ProductRow";
import type { SanPhamThe } from "@/components/ProductCard";
import {
  COT_DANH_SACH,
  anhSanPham,
  tachAnh,
} from "@/lib/san-pham";
import { LINH_VUC } from "@/constants/trang-chu";

export const revalidate = 60;

const laySanPham = cache(async (id: string) => {
  if (!/^\d+$/.test(id)) return null;
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) console.warn(`Lỗi lấy sản phẩm ${id}:`, error.message);
  return data;
});

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await props.params;
  const product = await laySanPham(id);
  if (!product) return { title: "Không tìm thấy sản phẩm" };
  const chu = String(product.description || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return {
    title: `${product.title} | Nhà Thuốc Thiên Hậu`,
    description: chu.slice(0, 155) || undefined,
  };
}

// Sản phẩm gợi ý: ưu tiên cùng lĩnh vực đẩy bán, rồi cùng nhóm, rồi cùng danh mục
async function layGoiY(product: any): Promise<SanPhamThe[]> {
  const cungLinhVuc = LINH_VUC.filter((l) =>
    l.sanPham.includes(Number(product.id)),
  ).flatMap((l) => l.sanPham);

  const ds: any[] = [];
  const them = (rows: any[] | null) => {
    for (const r of rows || []) {
      if (
        r.id !== product.id &&
        r.is_out_of_stock !== true &&
        r.is_prescription !== true &&
        !ds.some((x) => x.id === r.id)
      ) {
        ds.push(r);
      }
    }
  };
  const goc = () => supabase.from("products").select(COT_DANH_SACH);

  if (cungLinhVuc.length > 0) {
    const { data } = await goc().in("id", cungLinhVuc);
    them(data);
  }
  if (ds.length < 6 && product.sub_category) {
    const { data } = await goc()
      .eq("sub_category", product.sub_category)
      .limit(20);
    them(data);
  }
  if (ds.length < 6 && product.category) {
    const { data } = await goc().eq("category", product.category).limit(30);
    them(data);
  }
  return ds.slice(0, 12) as SanPhamThe[];
}

export default async function ProductDetail(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const product = await laySanPham(id);

  if (!product) {
    return (
      <main className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-brand">
          Không tìm thấy sản phẩm này
        </h1>
        <p className="mt-2 text-gray-600">
          Sản phẩm có thể đã ngừng bán hoặc đường link bị sai.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-full bg-action px-6 py-3 font-semibold text-white hover:bg-action-dark"
        >
          Về trang chủ
        </Link>
      </main>
    );
  }

  const laThuoc = product.category === "Thuốc";
  const isRx = laThuoc && product.is_prescription === true;
  const laTPCN = product.category === "Thực phẩm chức năng";
  const isOutOfStock = product.is_out_of_stock === true;
  const goiY = await layGoiY(product);

  const soAnh = Math.max(1, tachAnh(product.img).length);
  const images = Array.from({ length: soAnh }, (_, i) =>
    anhSanPham(product.id, i),
  );
  const moTa = String(product.description || "").trim();
  const moTaHtml = /<[a-z][\s\S]*>/i.test(moTa);
  const thongTinThuoc = [
    { ten: "Chỉ định", noiDung: product.indications },
    { ten: "Chống chỉ định", noiDung: product.contraindications },
  ].filter((t) => t.noiDung);

  return (
    <main className="container mx-auto space-y-4 px-3 pb-4 pt-4 md:space-y-6 md:px-4">
      <nav aria-label="Đường dẫn" className="text-sm text-gray-600">
        <ol className="flex items-center gap-1 whitespace-nowrap">
          <li>
            <Link href="/" className="hover:text-action hover:underline">
              Trang chủ
            </Link>
          </li>
          {product.category && (
            <li className="flex items-center gap-1">
              <ChevronRight size={14} aria-hidden />
              <Link
                href={`/category/${encodeURIComponent(product.category)}`}
                className="hover:text-action hover:underline"
              >
                {product.category}
              </Link>
            </li>
          )}
          <li className="flex min-w-0 items-center gap-1">
            <ChevronRight size={14} aria-hidden className="shrink-0" />
            <span aria-current="page" className="truncate text-gray-900">
              {product.title}
            </span>
          </li>
        </ol>
      </nav>

      <div className="grid gap-6 rounded-2xl bg-white p-4 md:grid-cols-[5fr_6fr] md:gap-10 md:p-6">
        <ProductGallery
          images={images}
          title={product.title}
          isOutOfStock={isOutOfStock}
        />

        <div>
          <p className="text-sm text-gray-600">
            {product.brand && (
              <>
                Thương hiệu{" "}
                <span className="font-semibold text-action">
                  {product.brand}
                </span>
                <span className="mx-2 text-gray-300">|</span>
              </>
            )}
            Mã {product.sku || product.id}
          </p>
          <h1 className="mt-1.5 text-xl font-bold leading-snug text-gray-900 md:text-2xl">
            {isRx && (
              <span className="mr-2 inline-block rounded bg-red-600 px-1.5 py-0.5 align-middle text-xs text-white">
                Rx
              </span>
            )}
            {product.title}
          </h1>

          <div className="mt-4">
            <ProductInfoAction
              product={{
                id: product.id,
                title: product.title,
                price: product.price,
                old_price: product.old_price,
                unit: product.unit,
                sku: product.sku,
                conversion_units: product.conversion_units,
                is_flash_sale: product.is_flash_sale,
                flash_sale_price: product.flash_sale_price,
                flash_sale_start: product.flash_sale_start,
                flash_sale_end: product.flash_sale_end,
              }}
              isRx={isRx}
              isOutOfStock={isOutOfStock}
            />
          </div>

          <ul className="mt-6 space-y-3 border-t border-gray-100 pt-5 text-sm text-gray-800">
            <li className="flex items-center gap-3">
              <ShieldCheck size={20} className="text-action" aria-hidden />
              Hàng chính hãng
            </li>
            <li className="flex items-center gap-3">
              <Truck size={20} className="text-action" aria-hidden />
              Freeship toàn quốc cho đơn từ 99K
            </li>
            <li className="flex items-center gap-3">
              <MessageCircle size={20} className="text-action" aria-hidden />
              Dược sĩ tư vấn qua Zalo trước khi mua
            </li>
          </ul>
        </div>
      </div>

      {laThuoc && thongTinThuoc.length > 0 && (
        <section className="grid gap-6 rounded-2xl bg-white p-4 md:grid-cols-2 md:p-6">
          {thongTinThuoc.map((t) => (
            <div key={t.ten}>
              <h2 className="text-lg font-bold text-brand">{t.ten}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-800 md:text-base">
                {t.noiDung}
              </p>
            </div>
          ))}
        </section>
      )}

      <ProductSpecs product={product} />

      {moTa && (
        <section className="rounded-2xl bg-white p-4 md:p-6">
          <h2 className="text-lg font-bold text-brand md:text-xl">
            Mô tả sản phẩm
          </h2>
          {moTaHtml ? (
            <div
              className="mo-ta mt-3 max-w-3xl leading-relaxed text-gray-800"
              dangerouslySetInnerHTML={{ __html: moTa }}
            />
          ) : (
            <p className="mt-3 max-w-3xl whitespace-pre-line leading-relaxed text-gray-800">
              {moTa}
            </p>
          )}
        </section>
      )}

      {laTPCN && (
        <p className="text-sm text-gray-600">
          Thực phẩm này không phải là thuốc và không có tác dụng thay thế thuốc
          chữa bệnh.
        </p>
      )}

      <div className="pt-4">
        <ProductRow tieuDe="Sản phẩm liên quan" sanPham={goiY} />
      </div>
    </main>
  );
}
