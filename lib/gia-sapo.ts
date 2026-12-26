import { parsePrice } from "@/lib/format-price";

// Đọc file giá xuất từ Sapo và so với giá trên web.
// Giá web = "Giá bán lẻ" trong Sapo. Món Sapo chưa có giá (0đ, để trống) thì bỏ qua.

export const NGUONG_DUYET = 30; // Lệch quá số phần trăm này phải tự tay duyệt
export const GIA_TOI_DA = 100_000_000;

export interface DongFile {
  sku: string;
  ten: string;
  gia: number;
  trungKhacGia: boolean; // Mã này có nhiều dòng với giá khác nhau
}

export interface SanPhamWeb {
  id: number;
  sku: string | null;
  title: string;
  price: number | string | null;
  conversion_units?: unknown;
}

// Một giá sẽ đổi. chiSo = null là giá chính, còn lại là vị trí trong conversion_units
export interface DongDoi {
  khoa: string;
  id: number;
  chiSo: number | null;
  sku: string;
  ten: string;
  donVi: string;
  cu: number;
  moi: number;
  phanTram: number | null;
  canDuyet: boolean;
}

const khongDau = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

// "PL_Giá bán lẻ" -> "gia ban le", "Mã SKU*" -> "ma sku"
const chuanCot = (s: unknown) =>
  khongDau(s)
    .replace(/^\s*pl_/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const chuanSku = (s: unknown) =>
  String(s ?? "")
    .trim()
    .toUpperCase();

const COT_SKU = ["ma sku", "sku"];
const COT_TEN = [
  "ten phien ban san pham",
  "ten san pham",
  "ten san pham sapo",
  "ten",
];
// Lấy cột đầu tiên có trong file theo thứ tự này
const COT_GIA = ["gia ban le", "gia hien tai tren web", "gia", "price", "wed"];

// 12500 | "12.500" | "12,500" | "12500.00" | "12.500,00đ"
export function docGia(o: unknown): number {
  if (typeof o === "number") return Number.isFinite(o) ? Math.round(o) : 0;
  const s = String(o ?? "").replace(/[^\d.,-]/g, "");
  if (!s) return 0;
  const boThapPhan = s.replace(/[.,]\d{1,2}$/, "");
  const n = Number(boThapPhan.replace(/[.,]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function docBang(bang: unknown[][]) {
  // Dòng tiêu đề có thể không nằm ở dòng đầu
  const viTri = bang
    .slice(0, 15)
    .findIndex((dong) =>
      (dong || []).some((o) => COT_SKU.includes(chuanCot(o))),
    );
  if (viTri < 0) {
    throw new Error(
      'File này không có cột "Mã SKU". Bạn hãy xuất lại file sản phẩm từ Sapo.',
    );
  }
  const cot = Array.from(bang[viTri], chuanCot);
  const tim = (ds: string[]) => {
    for (const ten of ds) {
      const i = cot.indexOf(ten);
      if (i >= 0) return i;
    }
    return -1;
  };
  const cSku = tim(COT_SKU);
  const cTen = tim(COT_TEN);
  const cGia = tim(COT_GIA);
  if (cGia < 0) {
    throw new Error(
      'File này không có cột "Giá bán lẻ". Khi xuất file ở Sapo, bạn bấm "Tùy chọn trường hiển thị" và tích thêm "Giá bán lẻ".',
    );
  }

  const theoSku = new Map<string, DongFile>();
  const giaKhong = new Set<string>();
  for (const dong of bang.slice(viTri + 1)) {
    const sku = String(dong?.[cSku] ?? "").trim();
    if (!sku) continue;
    const khoa = chuanSku(sku);
    const gia = docGia(dong[cGia]);
    if (gia <= 0 || gia > GIA_TOI_DA) {
      giaKhong.add(khoa);
      continue;
    }
    const truoc = theoSku.get(khoa);
    theoSku.set(khoa, {
      sku,
      ten: cTen >= 0 ? String(dong[cTen] ?? "").trim() : "",
      gia,
      trungKhacGia: !!truoc && (truoc.trungKhacGia || truoc.gia !== gia),
    });
  }
  for (const khoa of theoSku.keys()) giaKhong.delete(khoa);
  return {
    theoSku,
    giaKhong,
    tenCotGia: String(bang[viTri][cGia]).replace(/^PL_|\*/g, ""),
  };
}

export function docQuyCach(quyDoi: unknown): Record<string, unknown>[] {
  let q = quyDoi;
  if (typeof q === "string") {
    try {
      q = JSON.parse(q);
    } catch {
      return [];
    }
  }
  return Array.isArray(q) ? q : [];
}

export function soSanh(
  web: SanPhamWeb[],
  { theoSku, giaKhong }: Pick<ReturnType<typeof docBang>, "theoSku" | "giaKhong">,
) {
  const doi: DongDoi[] = [];
  const webKhongCo: SanPhamWeb[] = []; // Đang bán trên web nhưng file không có mã
  const webGiaKhong: SanPhamWeb[] = []; // Có mã nhưng Sapo để giá 0
  const daGap = new Set<string>();
  let khongDoi = 0;

  const xet = (
    p: SanPhamWeb,
    sku: unknown,
    giaCu: unknown,
    chiSo: number | null,
    donVi: string,
  ) => {
    const khoa = chuanSku(sku);
    const f = khoa ? theoSku.get(khoa) : undefined;
    if (!f) return false;
    daGap.add(khoa);
    const cu = parsePrice(giaCu as string);
    if (cu === f.gia) {
      khongDoi++;
      return true;
    }
    const phanTram = cu > 0 ? ((f.gia - cu) / cu) * 100 : null;
    doi.push({
      khoa: `${p.id}-${chiSo ?? "goc"}`,
      id: p.id,
      chiSo,
      sku: f.sku,
      ten: p.title,
      donVi,
      cu,
      moi: f.gia,
      phanTram,
      canDuyet:
        phanTram === null ||
        Math.abs(phanTram) > NGUONG_DUYET ||
        f.trungKhacGia,
    });
    return true;
  };

  for (const p of web) {
    if (!xet(p, p.sku, p.price, null, "")) {
      (giaKhong.has(chuanSku(p.sku)) ? webGiaKhong : webKhongCo).push(p);
    }
    docQuyCach(p.conversion_units).forEach((dv, i) => {
      if (dv?.sku) xet(p, dv.sku, dv.price, i, String(dv.unit_name ?? ""));
    });
  }

  const chuaDang = [...theoSku]
    .filter(([khoa]) => !daGap.has(khoa))
    .map(([, f]) => f);

  const doLech = (d: DongDoi) =>
    d.phanTram === null ? Infinity : Math.abs(d.phanTram);
  doi.sort((a, b) => doLech(b) - doLech(a));
  return { doi, khongDoi, chuaDang, webKhongCo, webGiaKhong };
}
