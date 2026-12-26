"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabaseClient";
import { formatPrice } from "@/lib/format-price";
import {
  NGUONG_DUYET,
  docBang,
  soSanh,
  type DongDoi,
  type SanPhamWeb,
} from "@/lib/gia-sapo";

// Cập nhật giá web theo file xuất từ Sapo, ba bước:
// chọn file -> xem món đổi giá (món lệch nhiều phải tự duyệt) -> cập nhật.

type KetQuaSo = ReturnType<typeof soSanh> & {
  tenFile: string;
  tenCotGia: string;
  soGiaKhong: number;
};
interface Lan {
  ma: string;
  luc: string;
  tenFile: string;
  trangThai: "dang-ghi" | "xong" | "da-hoan-tac";
  so: number;
}
type Duyet = "moi" | "cu" | undefined;

const goi = async (body: object) => {
  const r = await fetch("/api/admin/gia-sapo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const kq = await r.json().catch(() => ({}));
  if (!r.ok)
    throw new Error(kq.error || "Máy chủ không phản hồi, bạn thử lại nhé.");
  return kq;
};

const loiCua = (e: unknown) =>
  e instanceof Error ? e.message : "Có lỗi, bạn thử lại nhé.";

const taiTatCaSanPham = async () => {
  const ds: SanPhamWeb[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await supabase
      .from("products")
      .select("id, sku, title, price, conversion_units")
      .order("id")
      .range(i, i + 999);
    if (error) throw error;
    ds.push(...((data || []) as SanPhamWeb[]));
    if (!data || data.length < 1000) return ds;
  }
};

const xuatExcel = (dong: Record<string, string | number>[], ten: string) => {
  const sach = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(sach, XLSX.utils.json_to_sheet(dong), "Danh_sach");
  XLSX.writeFile(sach, ten);
};

const phanTramChu = (d: DongDoi) =>
  d.phanTram === null
    ? "Web chưa có giá"
    : `${d.phanTram > 0 ? "Tăng" : "Giảm"} ${Math.abs(d.phanTram).toFixed(
        Math.abs(d.phanTram) < 10 ? 1 : 0,
      ).replace(".", ",")}%`;

const NUT_CHINH =
  "inline-flex min-h-12 items-center justify-center rounded-lg bg-action px-6 font-bold text-white hover:bg-action-dark disabled:cursor-not-allowed disabled:bg-gray-300";
const NUT_PHU =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-gray-300 bg-white px-4 font-semibold text-gray-800 hover:border-blue-300 hover:text-action disabled:cursor-not-allowed disabled:text-gray-400";

function DongGia({
  d,
  children,
}: {
  d: DongDoi;
  children?: React.ReactNode;
}) {
  return (
    <li className="relative flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
      <div className="min-w-0 flex-1 basis-64">
        <a
          href={`/admin/products/${d.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold hover:text-action hover:underline"
        >
          {d.ten}
        </a>
        <p className="text-sm text-gray-600">
          {d.sku}
          {d.donVi && `, bán theo ${d.donVi}`}
        </p>
      </div>
      <div className="tabular-nums sm:text-right">
        <p>
          <span className="text-gray-600">{formatPrice(d.cu)}đ</span>
          <span aria-hidden> → </span>
          <span className="sr-only">đổi thành</span>
          <strong>{formatPrice(d.moi)}đ</strong>
        </p>
        <p className="text-sm text-gray-600">{phanTramChu(d)}</p>
      </div>
      {children}
    </li>
  );
}

export default function CapNhatGia() {
  const [dangDoc, setDangDoc] = useState(false);
  const [so, setSo] = useState<KetQuaSo | null>(null);
  const [duyet, setDuyet] = useState<Record<string, Duyet>>({});
  const [loi, setLoi] = useState("");
  const [tienDo, setTienDo] = useState("");
  const [xong, setXong] = useState<{ tin: string; ma?: string } | null>(null);
  const [lichSu, setLichSu] = useState<Lan[]>([]);
  const [hoiHoanTac, setHoiHoanTac] = useState<string | null>(null);
  const [keo, setKeo] = useState(false);
  const oFile = useRef<HTMLInputElement>(null);
  const dangChay = !!tienDo;

  const taiLichSu = useCallback(
    () =>
      fetch("/api/admin/gia-sapo", { cache: "no-store" })
        .then((r) => r.json())
        .then((kq) => setLichSu(kq.ds || []))
        .catch(() => {}),
    [],
  );
  useEffect(() => {
    taiLichSu();
  }, [taiLichSu]);

  const docFile = async (file?: File) => {
    if (!file || dangChay) return;
    setLoi("");
    setXong(null);
    setSo(null);
    setDuyet({});
    setDangDoc(true);
    try {
      const sach = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const bang = XLSX.utils.sheet_to_json<unknown[]>(
        sach.Sheets[sach.SheetNames[0]],
        { header: 1, raw: true },
      );
      const duLieu = docBang(bang);
      if (!duLieu.theoSku.size)
        throw new Error("File này không có dòng nào có giá.");
      setSo({
        ...soSanh(await taiTatCaSanPham(), duLieu),
        tenFile: file.name,
        tenCotGia: duLieu.tenCotGia,
        soGiaKhong: duLieu.giaKhong.size,
      });
    } catch (e) {
      setLoi(loiCua(e));
    } finally {
      setDangDoc(false);
      if (oFile.current) oFile.current.value = "";
    }
  };

  // Gọi máy chủ từng lượt tới khi hết danh sách
  const chayHet = async (viec: "ghi" | "hoan-tac", ma: string) => {
    const tong = { duoc: 0, hong: 0, boQua: 0 };
    for (let tu = 0; ; ) {
      const kq = await goi({ viec, ma, tu, coHong: tong.hong > 0 });
      tong.duoc += kq.duoc;
      tong.hong += kq.hong;
      tong.boQua += kq.boQua;
      tu = kq.tiep;
      setTienDo(
        `${viec === "ghi" ? "Đang cập nhật" : "Đang trả giá cũ"}: ${tu}/${kq.tong} sản phẩm`,
      );
      if (kq.xong) return tong;
    }
  };

  const canXem = so?.doi.filter((d) => d.canDuyet) || [];
  const thuong = so?.doi.filter((d) => !d.canDuyet) || [];
  const chuaChon = canXem.filter((d) => !duyet[d.khoa]).length;
  const seDoi = [...thuong, ...canXem.filter((d) => duyet[d.khoa] === "moi")];

  const capNhat = async () => {
    setLoi("");
    setTienDo("Đang lưu lại giá cũ...");
    let ma: string | undefined;
    try {
      ({ ma } = await goi({
        viec: "luu",
        tenFile: so?.tenFile,
        dong: seDoi.map(({ id, chiSo, moi }) => ({ id, chiSo, moi })),
      }));
      const kq = await chayHet("ghi", ma as string);
      setXong({
        ma,
        tin:
          `Đã cập nhật ${kq.duoc} giá.` +
          (kq.hong || kq.boQua
            ? ` Có ${kq.hong + kq.boQua} giá chưa đổi được, bạn tải lại file để làm tiếp.`
            : ""),
      });
      setSo(null);
    } catch (e) {
      setLoi(
        `${loiCua(e)}${ma ? " Một số giá có thể đã đổi. Giá cũ vẫn được giữ, bạn xem mục Các lần cập nhật gần đây." : ""}`,
      );
    } finally {
      setTienDo("");
      taiLichSu();
    }
  };

  const hoanTac = async (ma: string) => {
    setHoiHoanTac(null);
    setLoi("");
    setXong(null);
    setTienDo("Đang trả giá cũ...");
    try {
      const kq = await chayHet("hoan-tac", ma);
      setXong({
        tin:
          `Đã trả ${kq.duoc} giá về như cũ.` +
          (kq.boQua
            ? ` ${kq.boQua} giá được giữ nguyên vì đã sửa lại sau lần cập nhật này.`
            : "") +
          (kq.hong ? ` ${kq.hong} giá bị lỗi, bạn bấm Hoàn tác lần nữa.` : ""),
      });
      setSo(null);
    } catch (e) {
      setLoi(loiCua(e));
    } finally {
      setTienDo("");
      taiLichSu();
    }
  };

  const nutHoanTac = (ma: string) =>
    hoiHoanTac === ma ? (
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">Trả hết về giá cũ?</span>
        <button
          type="button"
          onClick={() => hoanTac(ma)}
          disabled={dangChay}
          className="min-h-11 rounded-lg bg-red-700 px-4 font-bold text-white hover:bg-red-800"
        >
          Đồng ý
        </button>
        <button
          type="button"
          onClick={() => setHoiHoanTac(null)}
          className={NUT_PHU}
        >
          Không
        </button>
      </span>
    ) : (
      <button
        type="button"
        onClick={() => setHoiHoanTac(ma)}
        disabled={dangChay}
        className={NUT_PHU}
      >
        Hoàn tác
      </button>
    );

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-4 pb-32 text-gray-900 md:p-8 md:pb-32">
      <div>
        <h1 className="text-2xl font-bold">Cập nhật giá từ Sapo</h1>
        <p className="mt-1 text-gray-600">
          Giá trên web lấy theo Giá bán lẻ trong Sapo.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">Bước 1. Chọn file Sapo</h2>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setKeo(true);
          }}
          onDragLeave={() => setKeo(false)}
          onDrop={(e) => {
            e.preventDefault();
            setKeo(false);
            docFile(e.dataTransfer.files[0]);
          }}
          className={`rounded-xl border p-5 ${
            keo ? "border-blue-500 bg-blue-50" : "border-gray-200 bg-white"
          }`}
        >
          <input
            ref={oFile}
            id="file-sapo"
            type="file"
            accept=".xlsx,.xls,.csv"
            className="peer sr-only"
            disabled={dangDoc || dangChay}
            onChange={(e) => docFile(e.target.files?.[0])}
          />
          <label
            htmlFor="file-sapo"
            className={`${NUT_CHINH} cursor-pointer peer-focus-visible:ring-4 peer-focus-visible:ring-blue-300`}
          >
            {dangDoc
              ? "Đang đọc file..."
              : so
                ? "Chọn file khác"
                : "Chọn file Excel"}
          </label>
          <p className="mt-3 text-gray-600">
            Dùng thẳng file tải từ Sapo về, không cần chép hay sửa gì.
          </p>
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold text-action">
              Cách tải file giá từ Sapo
            </summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5">
              <li>Trong Sapo, vào Sản phẩm, chọn Danh sách sản phẩm.</li>
              <li>Bấm Xuất file, chọn Tất cả sản phẩm.</li>
              <li>
                Bấm Tùy chọn trường hiển thị, tích Mã SKU và Giá bán lẻ.
              </li>
              <li>
                Bấm Xuất file. Sapo gửi file qua email, hoặc bạn vào Cấu hình,
                chọn Xuất/nhập file để tải về.
              </li>
            </ol>
          </details>
        </div>
      </section>

      <div aria-live="polite" className="space-y-4 empty:hidden">
        {loi && (
          <p className="rounded-xl bg-red-50 p-4 text-red-800">{loi}</p>
        )}
        {xong && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-green-300 bg-green-50 p-5">
            <p className="text-lg font-bold text-green-900">{xong.tin}</p>
            {xong.ma && nutHoanTac(xong.ma)}
          </div>
        )}
      </div>

      {so && (
        <section className="space-y-6">
          <div>
            <h2 className="text-lg font-bold">Bước 2. Xem các món đổi giá</h2>
            <p className="mt-1 text-gray-600">
              {so.doi.length
                ? `${so.doi.length} giá khác với Sapo, ${formatPrice(so.khongDoi)} giá đã đúng.`
                : `Cả ${formatPrice(so.khongDoi)} giá trên web đều đã đúng với Sapo, không cần cập nhật.`}{" "}
              Đang lấy giá ở cột {so.tenCotGia}.
            </p>
          </div>

          {canXem.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-white">
              <div className="rounded-t-xl bg-amber-50 p-4">
                <h3 className="font-bold">
                  Cần bạn duyệt: {canXem.length} giá lệch trên {NGUONG_DUYET}%
                </h3>
                <p className="mt-1 text-gray-700">
                  Có thể Sapo nhập nhầm, hoặc khác hộp với viên. Món nào chưa
                  chọn thì web vẫn giữ giá cũ.
                </p>
              </div>
              <ul className="divide-y divide-gray-100">
                {canXem.map((d) => (
                  <DongGia key={d.khoa} d={d}>
                    <div
                      role="group"
                      aria-label={`Chọn giá cho ${d.ten}`}
                      className="flex gap-2"
                    >
                      {(
                        [
                          ["moi", "Lấy giá Sapo"],
                          ["cu", "Giữ giá cũ"],
                        ] as const
                      ).map(([gt, ten]) => (
                        <button
                          key={gt}
                          type="button"
                          aria-pressed={duyet[d.khoa] === gt}
                          disabled={dangChay}
                          onClick={() =>
                            setDuyet((c) => ({
                              ...c,
                              [d.khoa]: c[d.khoa] === gt ? undefined : gt,
                            }))
                          }
                          className={`min-h-11 rounded-lg border px-4 font-semibold ${
                            duyet[d.khoa] === gt
                              ? "border-action bg-action text-white"
                              : "border-gray-300 bg-white hover:border-blue-300"
                          }`}
                        >
                          {ten}
                        </button>
                      ))}
                    </div>
                  </DongGia>
                ))}
              </ul>
            </div>
          )}

          {thuong.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-white">
              <h3 className="border-b border-gray-200 p-4 font-bold">
                Sẽ tự cập nhật: {thuong.length} giá
              </h3>
              <ul className="max-h-[32rem] divide-y divide-gray-100 overflow-y-auto">
                {thuong.map((d) => (
                  <DongGia key={d.khoa} d={d} />
                ))}
              </ul>
            </div>
          )}

          <details className="rounded-xl border border-gray-200 bg-white p-4">
            <summary className="cursor-pointer font-bold">
              Những món không khớp giữa Sapo và web
            </summary>
            <div className="mt-4 space-y-6">
              <div className="space-y-3">
                <p>
                  <strong>
                    {formatPrice(so.chuaDang.length)} mã có trong Sapo, chưa có
                    trên web.
                  </strong>{" "}
                  Đây không phải lỗi: món chưa đăng bán, hoặc là đơn vị khác
                  (hộp, lốc, combo) của món đã đăng.
                </p>
                {so.chuaDang.length > 0 && (
                  <button
                    type="button"
                    className={NUT_PHU}
                    onClick={() =>
                      xuatExcel(
                        so.chuaDang.map((f) => ({
                          "Mã SKU": f.sku,
                          "Tên sản phẩm": f.ten,
                          "Giá bán lẻ": f.gia,
                        })),
                        "Sapo_co_web_chua_dang.xlsx",
                      )
                    }
                  >
                    Tải danh sách này
                  </button>
                )}
              </div>
              {(
                [
                  [
                    so.webKhongCo,
                    "món đang bán trên web nhưng Sapo không có mã.",
                    "Mã có thể gõ sai hoặc đã xóa khỏi Sapo, nên giá không tự cập nhật được. Bấm vào tên để sửa lại mã SKU.",
                  ],
                  [
                    so.webGiaKhong,
                    "món đang bán trên web nhưng Sapo để giá 0đ.",
                    "Web giữ giá đang có. Bạn điền Giá bán lẻ trong Sapo rồi xuất lại file.",
                  ],
                ] as const
              )
                .filter(([ds]) => ds.length > 0)
                .map(([ds, ten, giai]) => (
                  <div key={ten}>
                    <p>
                      <strong>
                        {ds.length} {ten}
                      </strong>{" "}
                      {giai}
                    </p>
                    <ul className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                      {ds.map((p) => (
                        <li key={p.id}>
                          <a
                            href={`/admin/products/${p.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-action hover:underline"
                          >
                            {p.title}
                          </a>{" "}
                          <span className="text-gray-600">
                            {p.sku || "chưa có mã"}, {formatPrice(p.price)}đ
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              {so.soGiaKhong > 0 && (
                <p className="text-gray-600">
                  Đã bỏ qua {formatPrice(so.soGiaKhong)} mã trong file có giá 0đ
                  hoặc để trống.
                </p>
              )}
            </div>
          </details>
        </section>
      )}

      {lichSu.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Các lần cập nhật gần đây</h2>
          <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
            {lichSu.map((l) => (
              <li
                key={l.ma}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold">
                    {new Date(l.luc).toLocaleString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                      hour: "2-digit",
                      minute: "2-digit",
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </p>
                  <p className="break-words text-gray-600">
                    {l.so} giá, file {l.tenFile || "không tên"}
                    {l.trangThai === "dang-ghi" && ", bị dừng giữa chừng"}
                  </p>
                </div>
                {l.trangThai === "da-hoan-tac" ? (
                  <span className="text-gray-600">Đã hoàn tác</span>
                ) : (
                  l.ma !== xong?.ma && nutHoanTac(l.ma)
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {((so && so.doi.length > 0) || dangChay) && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
          {dangChay ? (
            <p role="status" className="font-bold">
              {tienDo}. Đừng tắt trang này.
            </p>
          ) : (
            <>
              <p>
                <strong>Bước 3. Cập nhật lên web</strong>
                <span className="block text-gray-600">
                  {chuaChon > 0
                    ? `Còn ${chuaChon} món chưa duyệt, sẽ giữ giá cũ.`
                    : "Giá cũ được lưu lại, có thể hoàn tác."}
                </span>
              </p>
              <button
                type="button"
                onClick={capNhat}
                disabled={!seDoi.length}
                className={NUT_CHINH}
              >
                Cập nhật {seDoi.length} giá
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
