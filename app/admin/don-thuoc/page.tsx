"use client";
import React, { useCallback, useEffect, useState } from "react";

interface DonThuoc {
  id: number;
  title: string;
  created_at: string;
  status: string;
  image_url: string;
  note: string | null;
  pharmacist_note: string | null;
  khach: { phone: string; display_name: string | null } | null;
}

const TRANG_THAI = [
  ["pending", "Chờ tư vấn"],
  ["consulted", "Đã tư vấn"],
  ["unreachable", "Chưa liên lạc được"],
  ["cancelled", "Đã hủy"],
];

function MotDon({ d, xong }: { d: DonThuoc; xong: () => void }) {
  const [tt, setTt] = useState(d.status || "pending");
  const [loiDan, setLoiDan] = useState(d.pharmacist_note || "");
  const [tin, setTin] = useState("");
  const sdt = d.khach?.phone.replace(/^84/, "0");

  const luu = async () => {
    setTin("Đang lưu...");
    const res = await fetch("/api/admin/don-thuoc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: d.id, status: tt, pharmacist_note: loiDan }),
    });
    const kq = await res.json().catch(() => ({}));
    setTin(res.ok ? "Đã lưu." : kq.error || "Chưa lưu được.");
    if (res.ok) xong();
  };

  return (
    <li className="grid gap-4 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-[200px_1fr]">
      {d.image_url ? (
        <a href={d.image_url} target="_blank" rel="noopener noreferrer">
          <img
            src={d.image_url}
            alt="Ảnh đơn thuốc, bấm để xem lớn"
            loading="lazy"
            className="h-52 w-full rounded-lg bg-gray-100 object-contain"
          />
        </a>
      ) : (
        <p className="flex h-52 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
          Không mở được ảnh
        </p>
      )}
      <div>
        <p className="font-bold">
          {d.khach?.display_name || "Khách hàng"}
          {sdt && (
            <a href={`tel:${sdt}`} className="ml-3 text-action hover:underline">
              {sdt}
            </a>
          )}
        </p>
        <p className="text-sm text-gray-600">
          Gửi lúc {new Date(d.created_at).toLocaleString("vi-VN")}
        </p>
        {d.note && (
          <p className="mt-2 whitespace-pre-line">Khách ghi: {d.note}</p>
        )}
        <label className="mt-3 block text-sm font-semibold">
          Lời dặn cho khách (khách sẽ thấy)
          <textarea
            rows={3}
            value={loiDan}
            onChange={(e) => setLoiDan(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-base font-normal"
          />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <select
            value={tt}
            onChange={(e) => setTt(e.target.value)}
            aria-label="Trạng thái đơn thuốc"
            className="h-11 rounded-lg border border-gray-300 bg-white px-3"
          >
            {TRANG_THAI.map(([id, ten]) => (
              <option key={id} value={id}>
                {ten}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={luu}
            className="h-11 rounded-lg bg-green-600 px-6 font-bold text-white hover:bg-green-700"
          >
            Lưu
          </button>
          <span role="status" className="text-sm text-gray-700">
            {tin}
          </span>
        </div>
      </div>
    </li>
  );
}

export default function AdminDonThuoc() {
  const [ds, setDs] = useState<DonThuoc[] | null>(null);
  const [loi, setLoi] = useState("");
  const [loc, setLoc] = useState("pending");

  const tai = useCallback(async () => {
    const res = await fetch("/api/admin/don-thuoc", { cache: "no-store" });
    const kq = await res.json().catch(() => ({}));
    if (res.ok) setDs(kq.donThuoc);
    else setLoi(kq.error || "Chưa tải được đơn thuốc.");
  }, []);
  useEffect(() => {
    tai();
  }, [tai]);

  const hien = (ds || []).filter((d) => loc === "all" || d.status === loc);

  return (
    <div className="mx-auto max-w-5xl p-4 text-gray-900 md:p-8">
      <h1 className="text-2xl font-bold">Đơn thuốc khách gửi</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {[...TRANG_THAI, ["all", "Tất cả"]].map(([id, ten]) => (
          <button
            key={id}
            type="button"
            aria-pressed={loc === id}
            onClick={() => setLoc(id)}
            className={`rounded-lg px-4 py-2 font-semibold ${
              loc === id
                ? "bg-green-600 text-white"
                : "border border-gray-300 bg-white hover:bg-gray-50"
            }`}
          >
            {ten} ({(ds || []).filter((d) => id === "all" || d.status === id).length})
          </button>
        ))}
      </div>
      {loi && <p className="mt-6 text-red-700">{loi}</p>}
      {ds && hien.length === 0 && (
        <p className="mt-6 rounded-xl border border-gray-200 bg-white p-10 text-center text-gray-600">
          Không có đơn thuốc nào ở mục này.
        </p>
      )}
      <ul className="mt-6 space-y-4">
        {hien.map((d) => (
          <MotDon key={`${d.id}-${d.status}`} d={d} xong={tai} />
        ))}
      </ul>
    </div>
  );
}
