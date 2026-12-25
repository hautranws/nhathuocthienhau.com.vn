"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgePercent,
  ClipboardList,
  CopyPlus,
  FileSpreadsheet,
  FileText,
  Flame,
  History,
  House,
  Image as Anh,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  ShoppingBag,
  Store,
  Tags,
  Ticket,
  Users,
  Warehouse,
  X,
  type LucideIcon,
} from "lucide-react";
import { safeSupabaseSignOut, supabase } from "@/lib/supabaseClient";

const MENU: { nhom: string; muc: [string, string, LucideIcon][] }[] = [
  { nhom: "", muc: [["Tổng quan", "/admin", House]] },
  {
    nhom: "Bán hàng",
    muc: [
      ["Đơn hàng", "/admin/orders", ClipboardList],
      ["Đơn thuốc khách gửi", "/admin/don-thuoc", FileText],
      ["Khách hàng", "/admin/customers", Users],
      ["Tin nhắn cũ", "/admin/chat", MessageCircle],
    ],
  },
  {
    nhom: "Sản phẩm",
    muc: [
      ["Danh sách sản phẩm", "/admin/products", Package],
      ["Thêm sản phẩm", "/admin/add", CopyPlus],
      ["Giá và tồn kho", "/admin/inventory", Warehouse],
      ["Cập nhật giá từ Excel", "/admin/sync-prices", FileSpreadsheet],
      ["Mã SKU", "/admin/manage-sku", Tags],
      ["Mới đăng gần đây", "/admin/activity", History],
    ],
  },
  {
    nhom: "Khuyến mãi",
    muc: [
      ["Giảm giá, Flash Sale", "/admin/flash-sale", BadgePercent],
      ["Mã giảm giá", "/admin/coupons", Ticket],
    ],
  },
  {
    nhom: "Bày hàng trên web",
    muc: [
      ["Khách hay mua", "/admin/best-sellers", Flame],
      ["Có thể bạn quan tâm", "/admin/trang-chu", LayoutGrid],
      ["Gợi ý ở giỏ hàng", "/admin/suggested-products", ShoppingBag],
      ["Banner tải lên", "/admin/banners", Anh],
      ["Chi nhánh", "/admin/stores", Store],
    ],
  },
];
const TAT_CA = MENU.flatMap((m) => m.muc);

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname() || "";
  const [duocVao, setDuocVao] = useState(false);
  const [moMenu, setMoMenu] = useState(false);

  // Máy chủ (middleware.ts) đã chặn người không phải admin.
  // Ở đây kiểm tra lại lần nữa để trang tự thoát khi hết phiên đăng nhập.
  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return router.replace("/login?redirect=/admin");
      const { data } = await supabase
        .from("admin_users")
        .select("id")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .maybeSingle();
      if (!data) return router.replace("/");
      setDuocVao(true);
    })();
  }, [router]);

  useEffect(() => setMoMenu(false), [pathname]);

  if (!duocVao) {
    return (
      <p className="flex min-h-screen items-center justify-center text-gray-600">
        Đang mở trang quản trị...
      </p>
    );
  }

  // Trang con (ví dụ /admin/products/12) thì sáng mục cha gần nhất
  const dangO = TAT_CA.map(([, href]) => href)
    .filter((h) => pathname === h || pathname.startsWith(`${h}/`))
    .sort((a, b) => b.length - a.length)[0];

  const menu = (
    <>
      <nav aria-label="Menu quản trị" className="flex-1 overflow-y-auto p-3">
        {MENU.map(({ nhom, muc }) => (
          <div key={nhom || "dau"} className="mb-2.5">
            {nhom && (
              <p className="px-3 pb-1 text-sm font-bold text-gray-500">
                {nhom}
              </p>
            )}
            {muc.map(([ten, href, Icon]) => (
              <Link
                key={href}
                href={href}
                aria-current={dangO === href ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] ${
                  dangO === href
                    ? "bg-green-600 font-bold text-white"
                    : "text-gray-800 hover:bg-blue-50"
                }`}
              >
                <Icon size={19} strokeWidth={1.75} aria-hidden /> {ten}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-gray-200 p-3">
        <Link
          href="/"
          target="_blank"
          className="block rounded-lg px-3 py-2.5 text-[15px] font-semibold text-action hover:bg-blue-50"
        >
          Mở trang bán hàng
        </Link>
        <button
          type="button"
          onClick={async () => {
            await safeSupabaseSignOut();
            window.location.href = "/login?redirect=/admin";
          }}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-[15px] text-gray-700 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut size={18} aria-hidden /> Đăng xuất
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-gray-50 lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-gray-200 bg-white lg:flex">
        <Link href="/admin" className="px-5 pb-1 pt-4">
          <img
            src="/trang-chu/logo.webp"
            alt="Nhà Thuốc Thiên Hậu"
            className="h-11 w-auto"
          />
        </Link>
        {menu}
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-gray-200 bg-white px-3 lg:hidden">
        <button
          type="button"
          aria-label="Mở menu"
          onClick={() => setMoMenu(true)}
          className="p-2"
        >
          <Menu size={24} aria-hidden />
        </button>
        <p className="font-bold text-brand">
          {TAT_CA.find(([, h]) => h === dangO)?.[0] || "Quản trị"}
        </p>
      </header>

      {moMenu && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu quản trị"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Đóng menu"
            onClick={() => setMoMenu(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative flex h-full w-72 max-w-[85%] flex-col bg-white">
            <button
              type="button"
              aria-label="Đóng menu"
              onClick={() => setMoMenu(false)}
              className="ml-auto p-3"
            >
              <X size={24} aria-hidden />
            </button>
            {menu}
          </div>
        </div>
      )}

      {children}
    </div>
  );
}
