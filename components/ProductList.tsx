"use client";
import React, { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import ProductCard, { type SanPhamThe } from "@/components/ProductCard";
import { donViDangBan } from "@/lib/san-pham";

// Danh sách sản phẩm có lọc giá và sắp xếp.
// Dùng chung cho trang danh mục và trang tìm kiếm.

const MOI_LAN = 24;

const KHOANG_GIA = [
  { id: "all", ten: "Tất cả mức giá", tu: 0, den: Infinity },
  { id: "d100", ten: "Dưới 100.000đ", tu: 0, den: 100000 },
  { id: "100-300", ten: "100.000đ đến 300.000đ", tu: 100000, den: 300000 },
  { id: "300-500", ten: "300.000đ đến 500.000đ", tu: 300000, den: 500000 },
  { id: "t500", ten: "Trên 500.000đ", tu: 500000, den: Infinity },
];

const TAT_CA = "Tất cả";

// Giá đang hiện trên thẻ (thẻ mở sẵn đơn vị cuối cùng)
const giaHien = (p: SanPhamThe) => {
  const ds = donViDangBan(p);
  return ds[ds.length - 1].price;
};

export default function ProductList({
  sanPham,
  locDanhMuc = false,
}: {
  sanPham: SanPhamThe[];
  locDanhMuc?: boolean;
}) {
  const [gia, setGia] = useState("all");
  const [danhMuc, setDanhMuc] = useState(TAT_CA);
  const [sapXep, setSapXep] = useState("de-xuat");
  const [soHien, setSoHien] = useState(MOI_LAN);
  const [moLoc, setMoLoc] = useState(false);

  const cacDanhMuc = useMemo(
    () => [
      TAT_CA,
      ...Array.from(
        new Set(sanPham.map((p) => p.category).filter(Boolean) as string[]),
      ).sort((a, b) => a.localeCompare(b, "vi")),
    ],
    [sanPham],
  );

  const ketQua = useMemo(() => {
    const k = KHOANG_GIA.find((x) => x.id === gia) || KHOANG_GIA[0];
    const ds = sanPham
      .map((p) => ({ p, g: giaHien(p) }))
      .filter(
        ({ p, g }) =>
          (danhMuc === TAT_CA || p.category === danhMuc) &&
          g >= k.tu &&
          g < k.den,
      );
    if (sapXep === "gia-tang") ds.sort((a, b) => a.g - b.g);
    if (sapXep === "gia-giam") ds.sort((a, b) => b.g - a.g);
    if (sapXep === "ten") {
      ds.sort((a, b) => a.p.title.localeCompare(b.p.title, "vi"));
    }
    return ds.map((x) => x.p);
  }, [sanPham, gia, danhMuc, sapXep]);

  const dangLoc = gia !== "all" || danhMuc !== TAT_CA;
  const xoaLoc = () => {
    setGia("all");
    setDanhMuc(TAT_CA);
    setSoHien(MOI_LAN);
  };

  const nhomChon = (
    ten: string,
    name: string,
    luaChon: { id: string; ten: string }[],
    dangChon: string,
    doi: (id: string) => void,
  ) => (
    <fieldset>
      <legend className="mb-2 font-semibold text-gray-900">{ten}</legend>
      {luaChon.map((l) => (
        <label
          key={l.id}
          className="flex cursor-pointer items-center gap-2.5 py-1.5 text-sm text-gray-700 hover:text-action"
        >
          <input
            type="radio"
            name={name}
            checked={dangChon === l.id}
            onChange={() => {
              doi(l.id);
              setSoHien(MOI_LAN);
            }}
            className="h-4 w-4 accent-action"
          />
          {l.ten}
        </label>
      ))}
    </fieldset>
  );

  return (
    <div className="lg:grid lg:grid-cols-[230px_1fr] lg:items-start lg:gap-5">
      <aside
        id="bo-loc"
        className={`${moLoc ? "block" : "hidden"} mb-4 space-y-5 rounded-xl bg-white p-4 lg:sticky lg:top-40 lg:mb-0 lg:block`}
      >
        {locDanhMuc &&
          cacDanhMuc.length > 2 &&
          nhomChon(
            "Danh mục",
            "danh-muc",
            cacDanhMuc.map((c) => ({ id: c, ten: c })),
            danhMuc,
            setDanhMuc,
          )}
        {nhomChon("Khoảng giá", "gia", KHOANG_GIA, gia, setGia)}
        {dangLoc && (
          <button
            type="button"
            onClick={xoaLoc}
            className="text-sm font-semibold text-action hover:underline"
          >
            Xóa bộ lọc
          </button>
        )}
      </aside>

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm text-gray-600" aria-live="polite">
            {ketQua.length} sản phẩm
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMoLoc(!moLoc)}
              aria-expanded={moLoc}
              aria-controls="bo-loc"
              className="flex h-10 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-900 lg:hidden"
            >
              <SlidersHorizontal size={16} aria-hidden /> Lọc
            </button>
            <select
              value={sapXep}
              onChange={(e) => setSapXep(e.target.value)}
              aria-label="Sắp xếp sản phẩm"
              className="h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm text-gray-900"
            >
              <option value="de-xuat">Đề xuất</option>
              <option value="gia-tang">Giá thấp đến cao</option>
              <option value="gia-giam">Giá cao đến thấp</option>
              <option value="ten">Tên A đến Z</option>
            </select>
          </div>
        </div>

        {ketQua.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {ketQua.slice(0, soHien).map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-xl bg-white px-4 py-16 text-center">
            <p className="font-semibold text-gray-900">
              {dangLoc
                ? "Không có sản phẩm nào khớp bộ lọc"
                : "Mục này chưa có sản phẩm trên web"}
            </p>
            {dangLoc ? (
              <button
                type="button"
                onClick={xoaLoc}
                className="mt-4 rounded-full bg-action px-6 py-2.5 text-sm font-semibold text-white hover:bg-action-dark"
              >
                Xóa bộ lọc
              </button>
            ) : (
              <p className="mt-1 text-sm text-gray-600">
                Nhắn Zalo để dược sĩ kiểm tra hàng tại nhà thuốc.
              </p>
            )}
          </div>
        )}

        {ketQua.length > soHien && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setSoHien(soHien + MOI_LAN)}
              className="rounded-full border border-action bg-white px-8 py-2.5 text-sm font-semibold text-action hover:bg-blue-50"
            >
              Xem thêm {Math.min(MOI_LAN, ketQua.length - soHien)} sản phẩm
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
