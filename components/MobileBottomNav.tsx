"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, LayoutGrid, MessageCircle, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";

const navItems = [
  { href: "/", label: "Trang chủ", icon: House },
  {
    href: "/category/Thực phẩm chức năng",
    label: "Danh mục",
    icon: LayoutGrid,
  },
  {
    href: "https://zalo.me/3788256104237241918",
    label: "Tư vấn",
    icon: MessageCircle,
  },
  { href: "/checkout", label: "Giỏ hàng", icon: ShoppingCart },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { totalItems } = useCart();

  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid grid-cols-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const ngoai = href.startsWith("http");
          const active = !ngoai && decodeURI(pathname || "") === href;
          return (
            <Link
              key={href}
              href={href}
              target={ngoai ? "_blank" : undefined}
              rel={ngoai ? "noopener noreferrer" : undefined}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-xs font-medium ${
                active ? "text-action" : "text-gray-600"
              }`}
            >
              <span className="relative">
                <Icon size={22} strokeWidth={1.75} aria-hidden />
                {href === "/checkout" && totalItems > 0 && (
                  <span className="absolute -right-3 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                    {totalItems}
                  </span>
                )}
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
