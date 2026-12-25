"use client";
import React from "react";
import { usePathname } from "next/navigation";

// Trang quản trị có menu riêng nên không hiện đầu trang, chân trang của web bán hàng
export default function KhungWeb({
  dau,
  cuoi,
  children,
}: {
  dau: React.ReactNode;
  cuoi: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return <>{children}</>;
  }
  return (
    <>
      {dau}
      {children}
      {cuoi}
    </>
  );
}
