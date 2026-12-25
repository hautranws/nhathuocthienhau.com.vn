"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import { trangThaiDon } from "@/lib/trang-thai-don";

interface TongQuan {
  choXuLy: number | null;
  donThuoc: number | null;
  hetHang: number | null;
  dangGiam: number | null;
  flash: number | null;
  homNay: { don: number; tien: number };
  tuan: { don: number; tien: number };
  ganDay: {
    id: number;
    created_at: string;
    customer_name: string;
    final_price: number | null;
    total_price: number;
    payment_status: string;
  }[];
}

export default function AdminTongQuan() {
  const [d, setD] = useState<TongQuan | null>(null);
  const [loi, setLoi] = useState("");

  useEffect(() => {
    fetch("/api/admin/tong-quan", { cache: "no-store" })
      .then(async (r) => {
        const kq = await r.json();
        if (!r.ok) throw new Error(kq.error);
        setD(kq);
      })
      .catch((e) => setLoi(e.message || "Chưa tải được số liệu."));
  }, []);

  const viec = [
    {
      so: d?.choXuLy,
      ten: "đơn hàng chờ xử lý",
      href: "/admin/orders",
      gap: true,
    },
    {
      so: d?.donThuoc,
      ten: "đơn thuốc chờ tư vấn",
      href: "/admin/don-thuoc",
      gap: true,
    },
    {
      so: d?.hetHang,
      ten: "sản phẩm hết hàng",
      href: "/admin/inventory",
      gap: false,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-4 text-gray-900 md:p-8">
      <h1 className="text-2xl font-bold">Tổng quan</h1>
      {loi && (
        <p className="rounded-lg bg-red-50 p-4 text-red-700">
          {loi} Bạn thử tải lại trang.
        </p>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">Việc cần làm</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {viec.map((v) => (
            <Link
              key={v.href}
              href={v.href}
              className={`rounded-xl border p-5 transition-colors ${
                v.gap && v.so
                  ? "border-amber-300 bg-amber-50 hover:bg-amber-100"
                  : "border-gray-200 bg-white hover:border-blue-300"
              }`}
            >
              <span className="block text-3xl font-bold tabular-nums">
                {v.so ?? "..."}
              </span>
              <span className="mt-1 block">{v.ten}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["Hôm nay", d?.homNay],
          ["7 ngày qua", d?.tuan],
        ].map(([ten, s]) => {
          const x = s as TongQuan["homNay"] | undefined;
          return (
            <div
              key={ten as string}
              className="rounded-xl border border-gray-200 bg-white p-5"
            >
              <h2 className="text-gray-600">{ten as string}</h2>
              <p className="mt-1 text-xl font-bold tabular-nums">
                {x ? `${formatPrice(x.tien)}đ` : "..."}
              </p>
              <p className="text-gray-600">
                {x ? `${x.don} đơn (không tính đơn hủy)` : ""}
              </p>
            </div>
          );
        })}
        <Link
          href="/admin/flash-sale"
          className="rounded-xl border border-gray-200 bg-white p-5 hover:border-blue-300"
        >
          <h2 className="text-gray-600">Khuyến mãi</h2>
          <p className="mt-1 text-xl font-bold tabular-nums">
            {d ? `${d.dangGiam ?? 0} món giảm giá` : "..."}
          </p>
          <p className="text-gray-600">
            {d ? `${d.flash ?? 0} món Flash Sale` : ""}
          </p>
        </Link>
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-bold">Đơn mới nhất</h2>
          <Link
            href="/admin/orders"
            className="font-semibold text-action hover:underline"
          >
            Xem tất cả
          </Link>
        </div>
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {(d?.ganDay || []).map((o) => {
            const tt = trangThaiDon(o.payment_status);
            return (
              <li key={o.id}>
                <Link
                  href="/admin/orders"
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-gray-50"
                >
                  <b className="w-14">#{o.id}</b>
                  <span className="min-w-0 flex-1 truncate">
                    {o.customer_name}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-sm font-semibold ${tt.mau}`}
                  >
                    {tt.ten}
                  </span>
                  <b className="tabular-nums">
                    {formatPrice(o.final_price ?? o.total_price)}đ
                  </b>
                </Link>
              </li>
            );
          })}
          {d && d.ganDay.length === 0 && (
            <li className="p-6 text-center text-gray-600">Chưa có đơn nào.</li>
          )}
        </ul>
      </section>
    </div>
  );
}
