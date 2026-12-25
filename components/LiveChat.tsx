import React from "react";
import { MessageCircle } from "lucide-react";
import { LIEN_HE } from "@/constants/trang-chu";

// Nút nhắn Zalo nổi ở góc màn hình
export default function LiveChat() {
  return (
    <a
      href={LIEN_HE.zalo}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-20 right-3 z-40 flex h-12 items-center gap-2 rounded-full bg-green-600 px-3.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-green-700 md:bottom-6 md:right-6 md:px-5"
    >
      <MessageCircle size={22} aria-hidden />
      <span className="sr-only md:not-sr-only">Hỏi dược sĩ</span>
    </a>
  );
}
