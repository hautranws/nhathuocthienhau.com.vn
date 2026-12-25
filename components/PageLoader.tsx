"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Thanh mảnh ở mép trên khi chuyển trang (không che màn hình)
export default function PageLoader() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 0);
    return () => window.clearTimeout(timer);
  }, [pathname, query]);

  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => setLoading(false), 8000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      const anchor = (e.target as HTMLElement).closest("a");
      if (
        anchor?.href &&
        !anchor.target &&
        anchor.origin === window.location.origin &&
        anchor.pathname + anchor.search !==
          window.location.pathname + window.location.search
      ) {
        setLoading(true);
      }
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  if (!loading) return null;

  return (
    <div
      role="progressbar"
      aria-label="Đang tải trang"
      className="thanh-tai fixed inset-x-0 top-0 z-[9999] h-[3px] bg-action"
    />
  );
}
