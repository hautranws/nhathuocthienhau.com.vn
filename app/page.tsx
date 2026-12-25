import React from "react";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { FileText, MapPin, MessageCircle, Package, Pill } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { COT_DANH_SACH, mucGiam } from "@/lib/san-pham";
import { layUuDai } from "@/lib/uu-dai";
import {
  BANNERS,
  BANNERS_GIUA,
  CHIEN_DICH,
  KHUNG_NOI_BAT,
  LIEN_HE,
  LINH_VUC,
  THUONG_HIEU,
  type BannerTrangChu,
} from "@/constants/trang-chu";
import Banner from "@/components/Banner";
import BanChay from "@/components/BanChay";
import BannerLeHoi from "@/components/BannerLeHoi";
import CategoryGrid from "@/components/CategoryGrid";
import FlashSale from "@/components/FlashSale";
import HangTinDung from "@/components/HangTinDung";
import KhoiSanPham from "@/components/KhoiSanPham";
import NhuCau from "@/components/NhuCau";
import ProductRow from "@/components/ProductRow";
import type { SanPhamThe } from "@/components/ProductCard";

export const dynamic = "force-dynamic"; // Render on-demand, không pre-render lúc build

const MA_DAY_BAN = Array.from(
  new Set([
    ...LINH_VUC.flatMap((l) => l.sanPham),
    ...KHUNG_NOI_BAT.sanPham,
    ...THUONG_HIEU.map((t) => t.sanPham),
    ...BANNERS.flatMap((b) => b.sanPham),
    ...BANNERS_GIUA.flatMap((b) => b.sanPham),
  ]),
).sort((a, b) => a - b);

// Lưu tạm 1 phút để trang chủ mở nhanh, không hỏi database ở mỗi lượt xem
const layDuLieu = unstable_cache(
  async () => {
    const [uuDai, dayBan, banChay, chonLoc] = await Promise.all([
      layUuDai(),
      supabaseAdmin.from("products").select(COT_DANH_SACH).in("id", MA_DAY_BAN),
      supabaseAdmin
        .from("products")
        .select(COT_DANH_SACH)
        .eq("is_best_seller", true)
        .limit(12),
      supabaseAdmin
        .from("products")
        .select(COT_DANH_SACH)
        .eq("is_homepage_visible", true)
        .order("id", { ascending: false })
        .limit(18),
    ]);
    const loi = dayBan.error || banChay.error || chonLoc.error;
    if (loi) throw new Error(loi.message);
    return {
      ...uuDai,
      dayBan: (dayBan.data || []) as unknown as SanPhamThe[],
      banChay: (banChay.data || []) as unknown as SanPhamThe[],
      chonLoc: (chonLoc.data || []) as unknown as SanPhamThe[],
    };
  },
  ["trang-chu", MA_DAY_BAN.join(",")],
  { revalidate: 60 },
);

// Số lĩnh vực đầu tiên được bày thành khối lớn, các lĩnh vực còn lại nằm trong
// khung "Bạn cần gì hôm nay?"
const SO_KHOI_LON = 4;

const LOI_TAT = [
  { ten: "Tư vấn với dược sĩ", href: LIEN_HE.zalo, icon: MessageCircle },
  { ten: "Tra cứu thuốc", href: "/tra-cuu-thuoc", icon: Pill },
  { ten: "Đơn hàng của tôi", href: "/profile/orders", icon: Package },
  { ten: "Đơn thuốc của tôi", href: "/profile/prescriptions", icon: FileText },
  { ten: "Tìm nhà thuốc", href: "/he-thong-nha-thuoc", icon: MapPin },
];

export default async function Home() {
  let duLieu: Awaited<ReturnType<typeof layDuLieu>> | null = null;
  try {
    duLieu = await layDuLieu();
  } catch (error) {
    console.error("Lỗi lấy dữ liệu trang chủ:", error);
  }

  // Chỉ đẩy bán món còn hàng và không phải thuốc kê đơn
  const theoMa = new Map(
    (duLieu?.dayBan || [])
      .filter((p) => !p.is_out_of_stock && !p.is_prescription)
      .map((p) => [Number(p.id), p]),
  );
  const chon = (ma: number[]) =>
    ma.flatMap((id) => {
      const p = theoMa.get(id);
      return p ? [p] : [];
    });
  const locBanner = (b: BannerTrangChu): BannerTrangChu => ({
    ...b,
    sanPham: b.sanPham.filter((id) => theoMa.has(id)),
  });

  const banners = BANNERS.map(locBanner).filter((b) => b.sanPham.length > 0);
  const bannersGiua = BANNERS_GIUA.map(locBanner).filter(
    (b) => b.sanPham.length > 0,
  );
  const khung = LINH_VUC.map((l) => ({ ...l, ds: chon(l.sanPham) })).filter(
    (l) => l.ds.length > 0,
  );

  const dangGiam = duLieu?.dangGiam || [];
  // Đọc từ dữ liệu lưu tạm nên kiểm tra lại giờ flash sale
  const giamDen = dangGiam.reduce((m, p) => Math.max(m, mucGiam(p)), 0);
  const thuongHieu = THUONG_HIEU.filter((t) => theoMa.has(t.sanPham)).map(
    (t) => ({
      ...t,
      giamDen: dangGiam
        .filter((p) => p.title.toLowerCase().includes(t.tuKhoa.toLowerCase()))
        .reduce((m, p) => Math.max(m, mucGiam(p)), 0),
    }),
  );

  return (
    <main>
      <h1 className="sr-only">Nhà Thuốc Thiên Hậu</h1>

      {CHIEN_DICH.hien && <BannerLeHoi giamDen={giamDen} />}

      <nav aria-label="Lối tắt" className="border-b border-blue-100">
        <ul className="no-scrollbar container mx-auto flex overflow-x-auto px-1 md:justify-between md:px-4">
          {LOI_TAT.map(({ ten, href, icon: Icon }) => {
            const ngoai = href.startsWith("http");
            return (
              <li key={ten} className="shrink-0">
                <Link
                  href={href}
                  target={ngoai ? "_blank" : undefined}
                  rel={ngoai ? "noopener noreferrer" : undefined}
                  className="flex items-center gap-2 whitespace-nowrap px-3 py-4 text-sm font-semibold text-brand hover:text-green-600"
                >
                  <Icon
                    size={20}
                    strokeWidth={1.75}
                    className="shrink-0 text-green-600"
                    aria-hidden
                  />
                  {ten}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="container mx-auto space-y-12 px-3 pb-4 pt-6 md:space-y-16 md:px-4 md:pt-10">
        {!duLieu && (
          <p className="rounded-2xl bg-nen p-8 text-center text-gray-700">
            Chưa tải được danh sách sản phẩm. Bạn thử tải lại trang, hoặc gọi{" "}
            <a
              href={`tel:${LIEN_HE.dienThoai}`}
              className="font-semibold text-action"
            >
              {LIEN_HE.dienThoaiHien}
            </a>{" "}
            để đặt hàng.
          </p>
        )}

        <FlashSale
          flash={duLieu?.flash || []}
          goiY={chon(KHUNG_NOI_BAT.sanPham)}
          tieuDeGoiY={KHUNG_NOI_BAT.tieuDe}
          moTaGoiY={KHUNG_NOI_BAT.moTa}
        />

        <BanChay
          sanPham={(duLieu?.banChay || []).filter((p) => !p.is_out_of_stock)}
        />

        <Banner banners={banners} />

        {khung.slice(0, SO_KHOI_LON).map((l, i) => (
          <KhoiSanPham
            key={l.id}
            id={l.id}
            tieuDe={l.ten}
            moTa={l.moTa}
            href={l.href}
            mau={i % 2 ? "xanhLa" : "xanhDuong"}
            sanPham={l.ds}
          />
        ))}

        <NhuCau
          muc={khung.slice(SO_KHOI_LON).map((l) => ({
            id: l.id,
            ten: l.ten,
            href: l.href,
            sanPham: l.ds,
          }))}
        />

        <Banner banners={bannersGiua} nho />

        <CategoryGrid />

        <HangTinDung ds={thuongHieu} />

        <ProductRow
          id="chon-loc"
          tieuDe="Có thể bạn quan tâm"
          sanPham={duLieu?.chonLoc || []}
        />

        <p className="text-xs leading-5 text-gray-600">
          Thực phẩm bảo vệ sức khỏe không phải là thuốc, không có tác dụng thay
          thế thuốc chữa bệnh. Đọc kỹ hướng dẫn sử dụng trước khi dùng.
        </p>
      </div>
    </main>
  );
}
