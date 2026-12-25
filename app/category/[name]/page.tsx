import React from "react";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import ProductList from "@/components/ProductList";
import type { SanPhamThe } from "@/components/ProductCard";
import { COT_DANH_SACH } from "@/lib/san-pham";
import { LINH_VUC } from "@/constants/trang-chu";

export const revalidate = 60;

// 1. Import dữ liệu để tra cứu tên hiển thị (Title) từ Mã (Key)
import {
  TPCN_DATA,
  DMP_DATA,
  CSCN_DATA,
  TBYT_DATA,
  THUOC_DATA,
} from "@/components/data";

// Gộp tất cả dữ liệu lại để dễ tìm kiếm
const ALL_DATA: any = {
  ...THUOC_DATA,
  ...TPCN_DATA,
  ...DMP_DATA,
  ...CSCN_DATA,
  ...TBYT_DATA,
};

// BẢN ĐỒ ÁNH XẠ TÊN DANH MỤC SANG DỮ LIỆU GỐC
const DATA_BY_CATEGORY: Record<string, any> = {
  Thuốc: THUOC_DATA,
  "Thực phẩm chức năng": TPCN_DATA,
  "Dược mỹ phẩm": DMP_DATA,
  "Chăm sóc cá nhân": CSCN_DATA,
  "Thiết bị y tế": TBYT_DATA,
};

// Sản phẩm đẩy bán (constants/trang-chu.ts) được xếp lên đầu danh mục
const THU_TU_DAY_BAN = new Map(
  LINH_VUC.flatMap((l) => l.sanPham).map((id, i) => [id, i]),
);

export default async function CategoryPage(props: {
  params: Promise<{ name: string }>;
  searchParams: Promise<{ sub?: string; group?: string; child?: string }>;
}) {
  // 1. Lấy dữ liệu từ đường dẫn
  const params = await props.params;
  const searchParams = await props.searchParams;

  // Giải mã tên danh mục cấp 1
  const categoryName = decodeURIComponent(params.name);

  // Lấy key từ URL
  const groupKey = searchParams.group;
  const subKey = searchParams.sub;
  const childKey = searchParams.child;

  // --- LOGIC DỊCH MÃ THÀNH TÊN HIỂN THỊ ---
  let groupTitle = "";
  let subTitle = "";
  let childTitle = "";
  let subCategories: any[] = [];
  let childCategories: any[] = [];

  // Tìm tên nhóm (Cấp 2)
  if (groupKey && ALL_DATA[groupKey]) {
    groupTitle = ALL_DATA[groupKey].title;
    subCategories = ALL_DATA[groupKey].items || [];
  }

  // Tìm tên mục con (Cấp 3)
  if (groupKey && subKey && ALL_DATA[groupKey]) {
    const foundItem = ALL_DATA[groupKey].items.find(
      (item: any) => item.sub === subKey,
    );
    if (foundItem) {
      subTitle = foundItem.title;
      if (foundItem.children) {
        childCategories = foundItem.children;
      }
    } else {
      subTitle = decodeURIComponent(subKey);
    }
  }

  // Lấy Child (Cấp 4)
  if (childCategories.length > 0 && childKey) {
    const foundChild = childCategories.find((c: any) => c.sub === childKey);
    if (foundChild) {
      childTitle = foundChild.title;
    }
  }

  // --- CÁC MỤC CON ĐỂ BẤM CHỌN ---
  const goc = `/category/${params.name}`;
  let mucCon: { ten: string; href: string; chon: boolean }[] = [];
  const currentData = DATA_BY_CATEGORY[categoryName];

  if (!groupKey && currentData) {
    const keys = Object.keys(currentData);
    if (keys.length === 1 && currentData[keys[0]].items) {
      mucCon = currentData[keys[0]].items.map((item: any) => ({
        ten: item.title,
        href: `${goc}?group=${keys[0]}&sub=${item.sub}`,
        chon: false,
      }));
    } else {
      mucCon = keys.map((key) => ({
        ten: currentData[key].title,
        href: `${goc}?group=${key}`,
        chon: false,
      }));
    }
  } else if (subKey && childCategories.length > 0) {
    const cha = `${goc}?group=${groupKey}&sub=${subKey}`;
    mucCon = [
      { ten: "Tất cả", href: cha, chon: !childKey },
      ...childCategories.map((c: any) => ({
        ten: c.title,
        href: `${cha}&child=${c.sub}`,
        chon: c.sub === childKey,
      })),
    ];
  } else if (subCategories.length > 0) {
    const cha = `${goc}?group=${groupKey}`;
    mucCon = [
      { ten: "Tất cả", href: cha, chon: !subKey },
      ...subCategories.map((item: any) => ({
        ten: item.title,
        href: `${cha}&sub=${item.sub}`,
        chon: item.sub === subKey,
      })),
    ];
  }

  // --- LẤY DỮ LIỆU TỪ SUPABASE ---
  let supabaseQuery = supabase
    .from("products")
    .select(COT_DANH_SACH)
    .eq("category", categoryName); // Dùng .eq thay vì .ilike %...% để tránh timeout

  // Nếu có childTitle (ưu tiên cao nhất)
  if (childTitle) {
    supabaseQuery = supabaseQuery.ilike("sub_category", `%${childTitle}%`);
  }
  // Nếu có subTitle
  else if (subTitle) {
    supabaseQuery = supabaseQuery.ilike("sub_category", `%${subTitle}%`);
  }
  // Nếu chỉ có group (ví dụ "Hỗ trợ tiêu hóa")
  else if (subCategories.length > 0) {
    // Tạo chuỗi OR filter cho các sub_category trong nhóm
    const orFilter = subCategories
      .map((item) => `sub_category.ilike.%${item.title}%`)
      .join(",");
    supabaseQuery = supabaseQuery.or(orFilter);
  }

  const { data: allProducts, error } = await supabaseQuery.limit(1000);

  if (error) {
    console.error("Lỗi Supabase:", error.message);
  }

  let finalProducts = (allProducts || []) as any[];

  // BỘ LỌC DỮ LIỆU
  if (childTitle) {
    finalProducts = finalProducts.filter(
      (p) =>
        p.sub_category &&
        p.sub_category.toLowerCase().includes(childTitle.toLowerCase()),
    );
  } else if (subTitle) {
    if (childCategories.length > 0) {
      const validChildNames = childCategories.map((c: any) =>
        c.title.toLowerCase(),
      );
      validChildNames.push(subTitle.toLowerCase());

      finalProducts = finalProducts.filter((p) => {
        if (!p.sub_category) return false;
        return validChildNames.some((name) =>
          p.sub_category.toLowerCase().includes(name),
        );
      });
    } else {
      finalProducts = finalProducts.filter(
        (p) =>
          p.sub_category &&
          p.sub_category.toLowerCase().includes(subTitle.toLowerCase()),
      );
    }
  } else if (subCategories.length > 0) {
    const validSubNames = subCategories.map((item: any) =>
      item.title.toLowerCase(),
    );
    finalProducts = finalProducts.filter((p) => {
      if (!p.sub_category) return false;
      return validSubNames.some((validName) =>
        p.sub_category.toLowerCase().includes(validName),
      );
    });
  }

  // Xếp: món đẩy bán, rồi các món khác, hết hàng để cuối
  const hang = (p: any) =>
    p.is_out_of_stock === true
      ? 100000
      : (THU_TU_DAY_BAN.get(Number(p.id)) ?? 10000);
  finalProducts.sort((a, b) => hang(a) - hang(b));

  const pageTitle = childTitle || subTitle || groupTitle || categoryName;
  const duongDan = [
    { ten: categoryName, href: goc },
    ...(groupTitle && groupTitle !== categoryName
      ? [{ ten: groupTitle, href: `${goc}?group=${groupKey}` }]
      : []),
    ...(subTitle
      ? [{ ten: subTitle, href: `${goc}?group=${groupKey}&sub=${subKey}` }]
      : []),
    ...(childTitle ? [{ ten: childTitle, href: "" }] : []),
  ];

  return (
    <main className="container mx-auto min-h-[70vh] px-3 pb-4 pt-4 md:px-4">
      <nav aria-label="Đường dẫn" className="text-sm text-gray-600">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link href="/" className="hover:text-action hover:underline">
              Trang chủ
            </Link>
          </li>
          {duongDan.map((d, i) => (
            <li key={d.ten} className="flex items-center gap-1">
              <ChevronRight size={14} aria-hidden />
              {i === duongDan.length - 1 ? (
                <span aria-current="page" className="text-gray-900">
                  {d.ten}
                </span>
              ) : (
                <Link
                  href={d.href}
                  className="hover:text-action hover:underline"
                >
                  {d.ten}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <h1 className="mt-3 text-2xl font-bold text-brand md:text-3xl">
        {pageTitle}
      </h1>

      {mucCon.length > 0 && (
        <ul className="no-scrollbar -mx-3 mt-4 flex gap-2 overflow-x-auto px-3 md:mx-0 md:flex-wrap md:px-0">
          {mucCon.map((m) => (
            <li key={m.href} className="shrink-0">
              <Link
                href={m.href}
                aria-current={m.chon ? "true" : undefined}
                className={`block whitespace-nowrap rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                  m.chon
                    ? "border-green-600 bg-green-600 text-white"
                    : "border-blue-100 bg-white text-brand hover:border-green-300 hover:text-green-600"
                }`}
              >
                {m.ten}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6">
        <ProductList
          key={`${groupKey}-${subKey}-${childKey}`}
          sanPham={finalProducts as SanPhamThe[]}
        />
      </div>
    </main>
  );
}
