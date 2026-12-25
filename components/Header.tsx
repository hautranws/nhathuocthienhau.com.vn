"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  LogOut,
  MapPin,
  Menu,
  Phone,
  Search,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { getSafeSupabaseUser, safeSupabaseSignOut } from "@/lib/supabaseClient";
import UserDropdown from "@/components/UserDropdown";
import SearchBar from "./header/SearchBar";
import { NAV_ITEMS } from "./header/constants";
import { LIEN_HE } from "@/constants/trang-chu";

interface MucCon {
  sub: string;
  title: string;
}
type Nhom = Record<string, { title: string; items: MucCon[] }>;

const TRA_CUU = [
  { ten: "Tra cứu thuốc", href: "/tra-cuu-thuoc" },
  { ten: "Tra cứu dược chất", href: "/tra-cuu-duoc-chat" },
  { ten: "Tra cứu dược liệu", href: "/tra-cuu-duoc-lieu" },
];

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { totalItems, cartHighlight } = useCart();
  const [user, setUser] = useState<any>(null);
  const [menuDiDong, setMenuDiDong] = useState(false);
  const [nhomMo, setNhomMo] = useState<string | null>(null);
  const [menuMo, setMenuMo] = useState<string | null>(null);
  const [tuKhoa, setTuKhoa] = useState("");

  useEffect(() => {
    getSafeSupabaseUser()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  // Chuyển trang thì đóng menu
  useEffect(() => {
    setMenuMo(null);
    setMenuDiDong(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuDiDong) return;
    const cu = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dong = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuDiDong(false);
    };
    window.addEventListener("keydown", dong);
    return () => {
      document.body.style.overflow = cu;
      window.removeEventListener("keydown", dong);
    };
  }, [menuDiDong]);

  const timKiem = (e: React.FormEvent) => {
    e.preventDefault();
    const q = tuKhoa.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <>
      <div className="bg-[#0d3fb8] text-white">
        <div className="container mx-auto flex h-9 items-center justify-center gap-6 px-4 text-xs font-medium md:justify-between md:text-sm">
          <p>Freeship toàn quốc cho đơn từ 99K</p>
          <div className="hidden items-center gap-6 md:flex">
            <a
              href={`tel:${LIEN_HE.dienThoai}`}
              className="flex items-center gap-1.5 hover:underline"
            >
              <Phone size={14} aria-hidden /> Tư vấn: {LIEN_HE.dienThoaiHien}
            </a>
            <Link
              href="/he-thong-nha-thuoc"
              className="flex items-center gap-1.5 hover:underline"
            >
              <MapPin size={14} aria-hidden /> Hệ thống nhà thuốc
            </Link>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-50 bg-gradient-to-b from-[#0d3fb8] to-[#1550d8] text-white">
        <div className="container mx-auto flex flex-wrap items-center gap-x-3 px-3 py-2.5 md:flex-nowrap md:gap-x-8 md:px-4 md:py-3">
          <button
            type="button"
            onClick={() => setMenuDiDong(true)}
            aria-label="Mở menu"
            className="-ml-1 p-2 md:hidden"
          >
            <Menu size={24} aria-hidden />
          </button>

          <Link href="/" className="shrink-0">
            <img
              src="/trang-chu/logo-trang.webp"
              alt="Nhà Thuốc Thiên Hậu"
              width={700}
              height={198}
              className="h-10 w-auto md:h-12"
            />
          </Link>

          <div className="hidden flex-1 md:block">
            <SearchBar />
          </div>

          <div className="ml-auto flex items-center gap-1 md:gap-3">
            {user ? (
              <UserDropdown user={user} />
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-2 rounded-full p-2 text-sm font-semibold hover:bg-white/15 md:px-4"
              >
                <UserRound size={22} strokeWidth={1.75} aria-hidden />
                <span className="sr-only md:not-sr-only">Đăng nhập</span>
              </Link>
            )}
            <Link
              href="/checkout"
              className={`relative flex items-center gap-2 rounded-full p-2 text-sm font-semibold transition-colors md:bg-[#0a2a94] md:px-5 md:py-2.5 md:hover:bg-[#08217a] ${
                cartHighlight ? "ring-2 ring-white" : ""
              }`}
            >
              <ShoppingCart size={22} strokeWidth={1.75} aria-hidden />
              <span className="sr-only md:not-sr-only">Giỏ hàng</span>
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </Link>
          </div>

          {/* Tìm kiếm trên điện thoại */}
          <form
            onSubmit={timKiem}
            role="search"
            className="relative mt-2 w-full md:hidden"
          >
            <input
              type="search"
              value={tuKhoa}
              onChange={(e) => setTuKhoa(e.target.value)}
              placeholder="Tìm tên thuốc, sản phẩm"
              aria-label="Tìm sản phẩm"
              enterKeyHint="search"
              className="h-11 w-full rounded-full bg-white pl-4 pr-12 text-base text-gray-900 outline-none focus:ring-2 focus:ring-[#ffc42e]"
            />
            <button
              type="submit"
              aria-label="Tìm"
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-action"
            >
              <Search size={20} aria-hidden />
            </button>
          </form>
        </div>

        {/* Thanh danh mục trên máy tính */}
        <nav
          aria-label="Danh mục sản phẩm"
          className="relative hidden border-b border-gray-200 bg-white text-gray-900 md:block"
          onMouseLeave={() => setMenuMo(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setMenuMo(null);
          }}
        >
          <ul className="container mx-auto flex gap-1 px-4">
            {NAV_ITEMS.map((item) => {
              const mo = menuMo === item.id;
              return (
                <li key={item.id} onMouseEnter={() => setMenuMo(item.id)}>
                  <div
                    className={`-ml-3 flex items-center border-b-2 ${
                      mo ? "border-action text-action" : "border-transparent"
                    }`}
                  >
                    <Link
                      href={item.href}
                      className="py-3 pl-3 text-sm font-semibold"
                    >
                      {item.label}
                    </Link>
                    <button
                      type="button"
                      aria-label={`Mở danh mục ${item.label}`}
                      aria-expanded={mo}
                      onClick={() => setMenuMo(mo ? null : item.id)}
                      className="px-2 py-3"
                    >
                      <ChevronDown size={16} aria-hidden />
                    </button>
                  </div>

                  {mo && (
                    <div className="absolute inset-x-0 top-full border-t border-gray-100 bg-white shadow-lg">
                      <div className="container mx-auto grid max-h-[70vh] grid-cols-3 gap-x-8 gap-y-6 overflow-y-auto px-4 py-6 lg:grid-cols-4">
                        {item.id === "THUOC" && (
                          <div>
                            <p className="font-bold text-brand">Tra cứu</p>
                            <ul className="mt-2 space-y-1.5 text-sm">
                              {TRA_CUU.map((t) => (
                                <li key={t.href}>
                                  <Link
                                    href={t.href}
                                    className="text-gray-700 hover:text-action hover:underline"
                                  >
                                    {t.ten}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {Object.entries(item.data as Nhom).map(
                          ([key, nhom]) => {
                            const motNhom =
                              Object.keys(item.data as Nhom).length === 1;
                            return (
                              <div
                                key={key}
                                className={
                                  motNhom ? "col-span-2 lg:col-span-3" : ""
                                }
                              >
                                <Link
                                  href={`${item.href}?group=${key}`}
                                  className="font-bold text-brand hover:text-action"
                                >
                                  {nhom.title}
                                </Link>
                                <ul
                                  className={`mt-2 text-sm ${
                                    motNhom
                                      ? "columns-2 gap-8 lg:columns-3 [&>li]:mb-1.5"
                                      : "space-y-1.5"
                                  }`}
                                >
                                  {nhom.items.map((m) => (
                                    <li key={m.sub}>
                                      <Link
                                        href={`${item.href}?group=${key}&sub=${m.sub}`}
                                        className="text-gray-700 hover:text-action hover:underline"
                                      >
                                        {m.title}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      {/* Menu điện thoại */}
      {menuDiDong && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-[70] flex md:hidden"
        >
          <button
            type="button"
            aria-label="Đóng menu"
            tabIndex={-1}
            onClick={() => setMenuDiDong(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative flex h-full w-[86%] max-w-sm flex-col bg-white">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <img
                src="/trang-chu/logo.webp"
                alt="Nhà Thuốc Thiên Hậu"
                className="h-9 w-auto"
              />
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setMenuDiDong(false)}
                className="p-2 text-gray-700"
              >
                <X size={24} aria-hidden />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pb-6">
              <ul>
                {NAV_ITEMS.map((item) => {
                  const mo = nhomMo === item.id;
                  return (
                    <li key={item.id} className="border-b border-gray-100">
                      <button
                        type="button"
                        aria-expanded={mo}
                        onClick={() => setNhomMo(mo ? null : item.id)}
                        className="flex w-full items-center justify-between px-4 py-3.5 text-left font-semibold"
                      >
                        {item.label}
                        <ChevronDown
                          size={18}
                          aria-hidden
                          className={mo ? "rotate-180" : ""}
                        />
                      </button>
                      {mo && (
                        <ul className="bg-surface py-1 text-sm">
                          <li>
                            <Link
                              href={item.href}
                              onClick={() => setMenuDiDong(false)}
                              className="block px-6 py-2.5 font-semibold text-action"
                            >
                              Tất cả {item.label.toLowerCase()}
                            </Link>
                          </li>
                          {Object.entries(item.data as Nhom).map(
                            ([key, nhom]) => (
                              <li key={key}>
                                <Link
                                  href={`${item.href}?group=${key}`}
                                  onClick={() => setMenuDiDong(false)}
                                  className="block px-6 py-2.5"
                                >
                                  {nhom.title}
                                </Link>
                              </li>
                            ),
                          )}
                        </ul>
                      )}
                    </li>
                  );
                })}
                {[
                  ...TRA_CUU,
                  { ten: "Hệ thống nhà thuốc", href: "/he-thong-nha-thuoc" },
                ].map((t) => (
                  <li key={t.href} className="border-b border-gray-100">
                    <Link
                      href={t.href}
                      className="flex items-center justify-between px-4 py-3.5 font-semibold"
                    >
                      {t.ten}
                      <ChevronRight size={18} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="space-y-3 px-4 pt-5">
                <a
                  href={`tel:${LIEN_HE.dienThoai}`}
                  className="flex items-center justify-center gap-2 rounded-full border border-action py-2.5 font-semibold text-action"
                >
                  <Phone size={18} aria-hidden /> Gọi {LIEN_HE.dienThoaiHien}
                </a>
                {user && (
                  <button
                    type="button"
                    onClick={async () => {
                      await safeSupabaseSignOut();
                      window.location.reload();
                    }}
                    className="flex w-full items-center justify-center gap-2 py-2 text-sm font-semibold text-gray-700"
                  >
                    <LogOut size={18} aria-hidden /> Đăng xuất
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
