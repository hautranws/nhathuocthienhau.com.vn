"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { formatPrice, parsePrice } from "@/lib/format-price";
import {
  COT_DANH_SACH,
  anhSanPham,
  danhSachDonVi,
  phanTramGiam,
} from "@/lib/san-pham";
import { LINH_VUC } from "@/constants/trang-chu";
import type { SanPhamThe } from "@/components/ProductCard";

// Trang đặt giảm giá hàng loạt.
// - Giảm giá thường: đổi giá bán, giá cũ được giữ lại để gạch ngang và để hoàn lại.
// - Flash Sale: giữ nguyên giá bán, chỉ giảm trong khung giờ đã chọn.

const GIAM_TOI_DA = 50; // Mức tối đa của khuyến mại giảm giá thông thường
const lamTron = (n: number) =>
  n >= 100000 ? Math.round(n / 1000) * 1000 : Math.round(n / 100) * 100;
const giamCon = (gia: number, phanTram: number) =>
  lamTron(gia * (1 - phanTram / 100));

// Giá gốc: nếu đang giảm sẵn thì lấy giá cũ, để không giảm chồng lên nhau
const giaGoc = (p: SanPhamThe) => {
  const dv = danhSachDonVi(p)[0];
  return dv.old_price > dv.price ? dv.old_price : dv.price;
};
const dangGiamThuong = (p: SanPhamThe) =>
  danhSachDonVi(p).some((dv) => phanTramGiam(dv) > 0);
const hetHanFlash = (p: SanPhamThe) =>
  new Date(p.flash_sale_end || "").getTime() <= Date.now();

const docDonVi = (p: SanPhamThe): any[] | null => {
  let q: any = p.conversion_units;
  if (typeof q === "string") {
    try {
      q = JSON.parse(q);
    } catch {
      return null;
    }
  }
  return Array.isArray(q) ? q : null;
};

// Đổi giá mọi đơn vị (Viên, Vỉ, Hộp...) theo cùng một cách
const doiGia = (
  p: SanPhamThe,
  cach: (gia: number, giaCu: number) => { price: number; old_price: number },
) => {
  const quyDoi = docDonVi(p);
  return {
    ...cach(parsePrice(p.price), parsePrice(p.old_price)),
    ...(quyDoi
      ? {
          conversion_units: JSON.stringify(
            quyDoi.map((dv) =>
              parsePrice(dv?.price) > 0
                ? {
                    ...dv,
                    ...cach(parsePrice(dv.price), parsePrice(dv.old_price)),
                  }
                : dv,
            ),
          ),
        }
      : {}),
  };
};

// Giờ trên máy người dùng, đúng định dạng của ô chọn ngày giờ
const choONgay = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

const MA_DAY_BAN = [...new Set(LINH_VUC.flatMap((l) => l.sanPham))];

export default function AdminFlashSale() {
  const [ds, setDs] = useState<SanPhamThe[]>([]);
  const [dangApDung, setDangApDung] = useState<SanPhamThe[]>([]);
  const [chon, setChon] = useState<Set<number>>(new Set());
  const [tuKhoa, setTuKhoa] = useState("");
  const [nguon, setNguon] = useState("Sản phẩm đẩy bán ở trang chủ");
  const [loai, setLoai] = useState<"thuong" | "flash">("thuong");
  const [phanTram, setPhanTram] = useState("10");
  const [batDau, setBatDau] = useState("");
  const [ketThuc, setKetThuc] = useState("");
  const [xacNhan, setXacNhan] = useState(false);
  const [ban, setBan] = useState(false);
  const [tin, setTin] = useState<{ loi: boolean; chu: string } | null>(null);

  const layDangApDung = useCallback(async () => {
    const [giam, flash] = await Promise.all([
      supabase
        .from("products")
        .select(COT_DANH_SACH)
        .not("old_price", "is", null)
        .neq("old_price", 0)
        .limit(1000),
      supabase
        .from("products")
        .select(COT_DANH_SACH)
        .eq("is_flash_sale", true)
        .limit(200),
    ]);
    const m = new Map<number, SanPhamThe>();
    for (const p of (giam.data || []) as unknown as SanPhamThe[]) {
      if (dangGiamThuong(p)) m.set(p.id, p);
    }
    for (const p of (flash.data || []) as unknown as SanPhamThe[]) {
      m.set(p.id, p);
    }
    setDangApDung([...m.values()]);
  }, []);

  const layDayBan = useCallback(async () => {
    const { data, error } = await supabase
      .from("products")
      .select(COT_DANH_SACH)
      .in("id", MA_DAY_BAN);
    if (error) setTin({ loi: true, chu: "Không tải được: " + error.message });
    const viTri = new Map(MA_DAY_BAN.map((id, i) => [id, i]));
    setDs(
      ((data || []) as unknown as SanPhamThe[]).sort(
        (a, b) => (viTri.get(a.id) ?? 0) - (viTri.get(b.id) ?? 0),
      ),
    );
    setNguon("Sản phẩm đẩy bán ở trang chủ");
  }, []);

  useEffect(() => {
    layDayBan();
    layDangApDung();
    const gio = new Date();
    gio.setMinutes(0, 0, 0);
    setBatDau(choONgay(gio));
    const het = new Date();
    het.setHours(22, 0, 0, 0);
    if (het <= gio) het.setDate(het.getDate() + 1);
    setKetThuc(choONgay(het));
  }, [layDayBan, layDangApDung]);

  const timKiem = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = tuKhoa.trim();
    if (!q) return layDayBan();
    const { data, error } = await supabase
      .from("products")
      .select(COT_DANH_SACH)
      .ilike("title", `%${q}%`)
      .limit(100);
    if (error) setTin({ loi: true, chu: "Không tìm được: " + error.message });
    setDs((data || []) as unknown as SanPhamThe[]);
    setNguon(`Kết quả tìm "${q}"`);
  };

  // Thuốc kê đơn không được khuyến mại nên không cho chọn
  const choPhep = (p: SanPhamThe) =>
    p.is_prescription !== true && giaGoc(p) > 0;
  const duocChon = useMemo(() => {
    const m = new Map([...dangApDung, ...ds].map((p) => [p.id, p]));
    return [...chon].flatMap((id) => {
      const p = m.get(id);
      return p ? [p] : [];
    });
  }, [chon, ds, dangApDung]);

  const pt = Number(phanTram);
  const loiNhap = !(pt >= 1 && pt <= GIAM_TOI_DA)
    ? `Nhập mức giảm từ 1 đến ${GIAM_TOI_DA}%.`
    : chon.size === 0
      ? "Tick chọn ít nhất một sản phẩm."
      : loai === "flash" && !(new Date(ketThuc) > new Date(batDau))
        ? "Giờ kết thúc phải sau giờ bắt đầu."
        : loai === "flash" && new Date(ketThuc).getTime() <= Date.now()
          ? "Giờ kết thúc đã qua."
          : "";

  const luu = async (viec: { p: SanPhamThe; moi: object }[], xong: string) => {
    setBan(true);
    setTin(null);
    const hong: string[] = [];
    for (const { p, moi } of viec) {
      const { data, error } = await supabase
        .from("products")
        .update(moi)
        .eq("id", p.id)
        .select("id");
      if (error || !data?.length) {
        hong.push(p.title + (error ? ` (${error.message})` : ""));
      }
    }
    await layDangApDung();
    if (tuKhoa.trim() && nguon.startsWith("Kết quả")) {
      const { data } = await supabase
        .from("products")
        .select(COT_DANH_SACH)
        .in(
          "id",
          ds.map((p) => p.id),
        );
      if (data) setDs(data as unknown as SanPhamThe[]);
    } else await layDayBan();
    setBan(false);
    setXacNhan(false);
    setChon(new Set());
    setTin(
      hong.length
        ? {
            loi: true,
            chu: `Chưa lưu được ${hong.length} món: ${hong.join("; ")}`,
          }
        : { loi: false, chu: xong },
    );
  };

  const apDung = () =>
    luu(
      duocChon.map((p) => ({
        p,
        moi:
          loai === "flash"
            ? {
                is_flash_sale: true,
                flash_sale_price: giamCon(parsePrice(p.price), pt),
                flash_sale_start: new Date(batDau).toISOString(),
                flash_sale_end: new Date(ketThuc).toISOString(),
              }
            : doiGia(p, (gia, giaCu) => {
                const goc = giaCu > gia ? giaCu : gia;
                return { price: giamCon(goc, pt), old_price: goc };
              }),
      })),
      `Đã giảm ${pt}% cho ${duocChon.length} sản phẩm. Trang chủ cập nhật sau khoảng 1 phút.`,
    );

  const boGiam = (cac: SanPhamThe[]) =>
    luu(
      cac.map((p) => ({
        p,
        moi: {
          ...(dangGiamThuong(p)
            ? doiGia(p, (gia, giaCu) => ({
                price: giaCu > gia ? giaCu : gia,
                old_price: 0,
              }))
            : {}),
          is_flash_sale: false,
          flash_sale_price: 0,
          flash_sale_start: null,
          flash_sale_end: null,
        },
      })),
      `Đã bỏ giảm giá ${cac.length} sản phẩm, giá trở về như cũ.`,
    );

  const chonDuoc = ds.filter(choPhep);
  const tatCa = chonDuoc.length > 0 && chonDuoc.every((p) => chon.has(p.id));
  const doiChon = (id: number) => {
    const m = new Set(chon);
    if (m.has(id)) m.delete(id);
    else m.add(id);
    setChon(m);
    setXacNhan(false);
  };

  const o =
    "h-11 rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900";

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 text-gray-900 md:p-6">
      <div>
        <Link href="/admin" className="text-sm text-action hover:underline">
          Quay lại trang quản trị
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Giảm giá và Flash Sale</h1>
        <p className="mt-1 text-gray-600">
          Tick chọn sản phẩm, nhập mức giảm rồi bấm Áp dụng. Khách trả đúng giá
          đã giảm khi đặt hàng.
        </p>
      </div>

      {tin && (
        <p
          role="status"
          className={`rounded-lg p-4 font-semibold ${
            tin.loi ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"
          }`}
        >
          {tin.chu}
        </p>
      )}

      {/* 1. Đang giảm */}
      <section className="rounded-xl bg-white p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">
            Đang giảm giá ({dangApDung.length})
          </h2>
          {dangApDung.length > 1 && (
            <button
              type="button"
              disabled={ban}
              onClick={() => {
                if (
                  window.confirm(
                    `Bỏ giảm giá cả ${dangApDung.length} sản phẩm?`,
                  )
                )
                  boGiam(dangApDung);
              }}
              className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
            >
              Bỏ giảm tất cả
            </button>
          )}
        </div>
        {dangApDung.length === 0 ? (
          <p className="mt-2 text-gray-600">Chưa có sản phẩm nào giảm giá.</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100">
            {dangApDung.map((p) => {
              const dv = danhSachDonVi(p)[0];
              const laFlash = p.is_flash_sale === true;
              const gia = laFlash ? parsePrice(p.flash_sale_price) : dv.price;
              const cu = laFlash ? dv.price : dv.old_price;
              return (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <img
                    src={anhSanPham(p.id)}
                    alt=""
                    loading="lazy"
                    className="h-12 w-12 shrink-0 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 font-semibold">{p.title}</p>
                    <p className="text-sm text-gray-600">
                      <b className="text-red-600">{formatPrice(gia)}đ</b>{" "}
                      <s>{formatPrice(cu)}đ</s> / {dv.unit_name}, giảm{" "}
                      {phanTramGiam({ price: gia, old_price: cu })}%
                      {laFlash &&
                        (hetHanFlash(p)
                          ? " (Flash Sale đã hết giờ)"
                          : `, Flash Sale đến ${new Date(p.flash_sale_end!).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}`)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={ban}
                    onClick={() => boGiam([p])}
                    className="shrink-0 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Bỏ giảm
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 2. Mức giảm */}
      <section className="sticky top-28 z-20 rounded-xl border border-gray-200 bg-white p-4 shadow-md md:p-5">
        <div className="flex flex-wrap items-end gap-4">
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">Kiểu giảm</legend>
            <div className="flex overflow-hidden rounded-lg border border-gray-300">
              {(
                [
                  ["thuong", "Giảm giá thường"],
                  ["flash", "Flash Sale có giờ"],
                ] as const
              ).map(([id, ten]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={loai === id}
                  onClick={() => {
                    setLoai(id);
                    setXacNhan(false);
                  }}
                  className={`h-11 px-4 text-sm font-semibold ${
                    loai === id ? "bg-action text-white" : "bg-white"
                  }`}
                >
                  {ten}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="text-sm font-semibold">
            <span className="mb-1 block">Giảm (%)</span>
            <input
              type="number"
              min={1}
              max={GIAM_TOI_DA}
              value={phanTram}
              onChange={(e) => {
                setPhanTram(e.target.value);
                setXacNhan(false);
              }}
              className={`${o} w-24`}
            />
          </label>
          {loai === "flash" && (
            <>
              <label className="text-sm font-semibold">
                <span className="mb-1 block">Bắt đầu</span>
                <input
                  type="datetime-local"
                  value={batDau}
                  onChange={(e) => setBatDau(e.target.value)}
                  className={o}
                />
              </label>
              <label className="text-sm font-semibold">
                <span className="mb-1 block">Kết thúc</span>
                <input
                  type="datetime-local"
                  value={ketThuc}
                  onChange={(e) => setKetThuc(e.target.value)}
                  className={o}
                />
              </label>
            </>
          )}
          <button
            type="button"
            disabled={ban || !!loiNhap}
            onClick={() => (xacNhan ? apDung() : setXacNhan(true))}
            className="h-11 rounded-lg bg-red-600 px-6 font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            {ban
              ? "Đang lưu..."
              : xacNhan
                ? `Đồng ý giảm ${pt}% cho ${chon.size} món`
                : `Áp dụng cho ${chon.size} món`}
          </button>
          {xacNhan && !ban && (
            <button
              type="button"
              onClick={() => setXacNhan(false)}
              className="h-11 px-2 font-semibold text-gray-700 hover:underline"
            >
              Thôi
            </button>
          )}
        </div>
        {loiNhap && <p className="mt-2 text-sm text-gray-600">{loiNhap}</p>}
      </section>

      {/* 3. Chọn sản phẩm */}
      <section className="rounded-xl bg-white p-4 md:p-5">
        <form onSubmit={timKiem} className="flex flex-wrap gap-2">
          <input
            type="search"
            value={tuKhoa}
            onChange={(e) => setTuKhoa(e.target.value)}
            placeholder="Tìm tên sản phẩm"
            aria-label="Tìm tên sản phẩm"
            className={`${o} min-w-0 flex-1`}
          />
          <button
            type="submit"
            className="h-11 rounded-lg bg-action px-5 font-semibold text-white hover:bg-action-dark"
          >
            Tìm
          </button>
          <button
            type="button"
            onClick={() => {
              setTuKhoa("");
              layDayBan();
            }}
            className="h-11 rounded-lg border border-gray-300 px-4 text-sm font-semibold"
          >
            Xem món đẩy bán
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between gap-3">
          <h2 className="font-bold">
            {nguon} ({ds.length})
          </h2>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={tatCa}
              onChange={() => {
                const m = new Set(chon);
                chonDuoc.forEach((p) => (tatCa ? m.delete(p.id) : m.add(p.id)));
                setChon(m);
                setXacNhan(false);
              }}
              className="h-5 w-5 accent-action"
            />
            Chọn tất cả
          </label>
        </div>

        <ul className="mt-2 divide-y divide-gray-100">
          {ds.map((p) => {
            const dv = danhSachDonVi(p);
            const duoc = choPhep(p);
            return (
              <li key={p.id}>
                <label
                  className={`flex items-center gap-3 py-2.5 ${
                    duoc ? "cursor-pointer hover:bg-gray-50" : "opacity-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!duoc}
                    checked={chon.has(p.id)}
                    onChange={() => doiChon(p.id)}
                    className="h-5 w-5 shrink-0 accent-action"
                  />
                  <img
                    src={anhSanPham(p.id)}
                    alt=""
                    loading="lazy"
                    className="h-12 w-12 shrink-0 object-contain"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-semibold">
                      {p.title}
                    </span>
                    <span className="text-sm text-gray-600">
                      Mã {p.id}
                      {!duoc && p.is_prescription && ", thuốc kê đơn"}
                      {p.is_out_of_stock && ", đang hết hàng"}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-sm">
                    {dv.map((d, i) => {
                      const goc =
                        loai === "thuong" && d.old_price > d.price
                          ? d.old_price
                          : d.price;
                      return (
                        <span key={i} className="block">
                          {formatPrice(goc)}đ / {d.unit_name}
                          {chon.has(p.id) && pt >= 1 && pt <= GIAM_TOI_DA && (
                            <b className="text-red-600">
                              {" "}
                              còn {formatPrice(giamCon(goc, pt))}đ
                            </b>
                          )}
                        </span>
                      );
                    })}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        {ds.length === 0 && (
          <p className="py-8 text-center text-gray-600">
            Không có sản phẩm nào.
          </p>
        )}
      </section>
    </div>
  );
}
