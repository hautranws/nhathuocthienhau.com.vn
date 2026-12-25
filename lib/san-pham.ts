import { parsePrice } from "@/lib/format-price";

// Các cột đủ để hiện thẻ sản phẩm.
// KHÔNG lấy cột "img" và "description" trong danh sách: có sản phẩm lưu thẳng
// ảnh vào cột img, lấy cả danh sách sẽ khiến trang nặng hàng chục MB.
export const COT_DANH_SACH =
  "id, title, price, old_price, unit, specification, category, sub_category, is_prescription, conversion_units, sku, is_out_of_stock, origin, is_flash_sale, flash_sale_price, flash_sale_start, flash_sale_end";

// Link ảnh của sản phẩm. so = 0 là ảnh chính, 1, 2, 3... là ảnh phụ.
export function anhSanPham(id: number | string, so = 0) {
  return `/api/anh/${id}/${so}`;
}

// Tách cột img thành danh sách ảnh (cột này có thể là 1 link hoặc một mảng JSON)
export function tachAnh(img: unknown): string[] {
  if (typeof img !== "string" || !img.trim()) return [];
  const chuoi = img.trim();
  if (chuoi.startsWith("[")) {
    try {
      const mang = JSON.parse(chuoi);
      if (Array.isArray(mang)) {
        return mang.filter((a) => typeof a === "string" && a.trim());
      }
    } catch {
      return [];
    }
  }
  return [chuoi];
}

export interface DonVi {
  unit_name: string;
  price: number;
  old_price: number;
  quantity: number;
  sku?: string;
  is_base: boolean;
}

interface SanPhamCoGia {
  unit?: string | null;
  price?: number | string | null;
  old_price?: number | string | null;
  sku?: string | null;
  conversion_units?: unknown;
}

// Danh sách đơn vị bán (Viên, Vỉ, Hộp...) kèm giá. Phần tử đầu là đơn vị gốc.
// Dùng chung cho thẻ sản phẩm, giỏ hàng và máy chủ để giá luôn khớp nhau.
export function danhSachDonVi(sanPham: SanPhamCoGia): DonVi[] {
  const ketQua: DonVi[] = [
    {
      unit_name: sanPham.unit?.trim() || "Đơn vị",
      price: parsePrice(sanPham.price),
      old_price: parsePrice(sanPham.old_price),
      quantity: 1,
      sku: sanPham.sku || undefined,
      is_base: true,
    },
  ];

  let quyDoi: unknown = sanPham.conversion_units;
  if (typeof quyDoi === "string") {
    try {
      quyDoi = JSON.parse(quyDoi);
    } catch {
      quyDoi = null;
    }
  }
  if (!Array.isArray(quyDoi)) return ketQua;

  for (const dv of quyDoi) {
    const ten = typeof dv?.unit_name === "string" ? dv.unit_name.trim() : "";
    const gia = parsePrice(dv?.price);
    if (!ten || gia <= 0) continue;
    ketQua.push({
      unit_name: ten,
      price: gia,
      old_price: parsePrice(dv.old_price),
      quantity: parsePrice(dv.quantity) || 1,
      sku: dv.sku || undefined,
      is_base: false,
    });
  }
  return ketQua;
}

interface SanPhamFlashSale {
  is_flash_sale?: boolean | null;
  flash_sale_price?: number | string | null;
  flash_sale_start?: string | null;
  flash_sale_end?: string | null;
}

// Giá flash sale đang chạy của đơn vị gốc (0 nếu không có)
export function giaFlashSale(sanPham: SanPhamFlashSale, luc = Date.now()) {
  if (!sanPham.is_flash_sale) return 0;
  if (!sanPham.flash_sale_start || !sanPham.flash_sale_end) return 0;
  const batDau = new Date(sanPham.flash_sale_start).getTime();
  const ketThuc = new Date(sanPham.flash_sale_end).getTime();
  if (!(luc >= batDau && luc <= ketThuc)) return 0;
  return parsePrice(sanPham.flash_sale_price);
}

// Danh sách đơn vị với giá ĐANG BÁN lúc này.
// Đang flash sale thì mọi đơn vị giảm cùng một tỉ lệ, giá cũ là giá thường ngày.
export function donViDangBan(
  sanPham: SanPhamCoGia & SanPhamFlashSale,
  luc = Date.now(),
): DonVi[] {
  const ds = danhSachDonVi(sanPham);
  const flash = giaFlashSale(sanPham, luc);
  const goc = ds[0].price;
  if (flash <= 0 || goc <= 0 || flash >= goc) return ds;
  return ds.map((dv) => ({
    ...dv,
    price: dv.is_base
      ? flash
      : Math.round((dv.price * flash) / goc / 100) * 100,
    old_price: Math.max(dv.price, dv.old_price),
  }));
}

// Phần trăm giảm thật của một đơn vị (0 nếu không giảm)
export function phanTramGiam(dv: { price: number; old_price: number }) {
  if (dv.price <= 0 || dv.old_price <= dv.price) return 0;
  return Math.round((1 - dv.price / dv.old_price) * 100);
}

// Mức giảm cao nhất trong các đơn vị của sản phẩm
export function mucGiam(sanPham: SanPhamCoGia & SanPhamFlashSale) {
  return Math.max(...donViDangBan(sanPham).map(phanTramGiam));
}

// Các mức giá hợp lệ của một sản phẩm lúc này (đã tính flash sale)
export function bangGia(sanPham: SanPhamCoGia & SanPhamFlashSale) {
  return donViDangBan(sanPham).map((dv) => ({
    unit: dv.unit_name,
    price: dv.price,
    is_base: dv.is_base,
  }));
}
