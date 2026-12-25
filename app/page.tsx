import React from "react";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import {
  FileText,
  MapPin,
  MessageCircle,
  Package,
  Pill,
  ShieldCheck,
} from "lucide-react";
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
import CategoryGrid from "@/components/CategoryGrid";
import ChienDich from "@/components/ChienDich";
import FlashSale from "@/components/FlashSale";
import ThuongHieuYeuThich from "@/components/ThuongHieuYeuThich";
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

  const hangLinhVuc = (ds: typeof khung) =>
    ds.map((l) => (
      <ProductRow
        key={l.id}
        id={l.id}
        tieuDe={l.ten}
        moTa={l.moTa}
        href={l.href}
        sanPham={l.ds}
      />
    ));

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

      <div className="bg-gradient-to-b from-[#1550d8] via-[#3f8df0] to-surface">
        {CHIEN_DICH.hien && <ChienDich giamDen={giamDen} />}
        <div className="container mx-auto space-y-3 px-3 pt-3 md:space-y-4 md:px-4 md:pt-0">
          <div className="grid gap-3 md:gap-4 lg:grid-cols-[1fr_300px]">
            <Banner banners={banners} />
            <div className="hidden grid-rows-2 gap-4 lg:grid">
              <a
                href={LIEN_HE.zalo}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col justify-between rounded-2xl bg-brand p-5 text-white transition-opacity hover:opacity-95"
              >
                <MessageCircle size={28} strokeWidth={1.5} aria-hidden />
                <span>
                  <span className="block text-lg font-bold leading-6">
                    Chưa biết chọn loại nào?
                  </span>
                  <span className="mt-1 block text-sm text-white/85">
                    Nhắn Zalo, dược sĩ tư vấn miễn phí
                  </span>
                </span>
              </a>
              <Link
                href="/he-thong-nha-thuoc"
                className="flex flex-col justify-between rounded-2xl bg-white p-5 text-brand transition-shadow hover:shadow-md"
              >
                <ShieldCheck size={28} strokeWidth={1.5} aria-hidden />
                <span>
                  <span className="block text-lg font-bold leading-6">
                    Hàng chính hãng
                  </span>
                  <span className="mt-1 block text-sm text-gray-600">
                    Mua trên web hoặc ghé nhà thuốc gần bạn
                  </span>
                </span>
              </Link>
            </div>
          </div>

          <ul className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 md:mx-0 md:grid md:grid-cols-5 md:gap-3 md:px-0">
            {LOI_TAT.map(({ ten, href, icon: Icon }) => {
              const ngoai = href.startsWith("http");
              return (
                <li key={ten} className="shrink-0">
                  <Link
                    href={href}
                    target={ngoai ? "_blank" : undefined}
                    rel={ngoai ? "noopener noreferrer" : undefined}
                    className="flex h-full items-center gap-2.5 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-gray-900 transition-shadow hover:shadow-md md:py-4"
                  >
                    <Icon
                      size={22}
                      strokeWidth={1.75}
                      className="shrink-0 text-action"
                      aria-hidden
                    />
                    <span className="whitespace-nowrap">{ten}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="container mx-auto space-y-8 px-3 pb-4 pt-8 md:space-y-12 md:px-4 md:pt-10">
        {!duLieu && (
          <p className="rounded-xl bg-white p-8 text-center text-gray-700">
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
        />

        <ProductRow
          id="ban-chay"
          tieuDe="Sản phẩm bán chạy"
          khung
          sanPham={(duLieu?.banChay || []).filter((p) => !p.is_out_of_stock)}
        />

        <CategoryGrid />

        <ThuongHieuYeuThich ds={thuongHieu} />

        {hangLinhVuc(khung.slice(0, 3))}

        {hangLinhVuc(khung.slice(3, 6))}

        <Banner banners={bannersGiua} nho />

        {hangLinhVuc(khung.slice(6))}

        <ProductRow
          id="chon-loc"
          tieuDe="Sản phẩm chọn lọc"
          sanPham={duLieu?.chonLoc || []}
        />

        <p className="text-xs leading-5 text-gray-500">
          Thực phẩm bảo vệ sức khỏe không phải là thuốc, không có tác dụng thay
          thế thuốc chữa bệnh. Đọc kỹ hướng dẫn sử dụng trước khi dùng.
        </p>
      </div>
    </main>
  );
}
