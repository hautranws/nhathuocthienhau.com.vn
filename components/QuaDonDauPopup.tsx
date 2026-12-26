"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { formatPrice } from "@/lib/format-price";
import type { QuaDonDau } from "@/lib/ma-don-dau";

// Popup giữa màn hình, hai lúc:
// 1. Khách chưa đăng nhập: mời đăng nhập bằng số điện thoại để nhận mã.
// 2. Vừa đăng nhập xong: báo đã nhận mã (hoặc báo số này đã từng đặt hàng).

const KHOA_MOI = "thien-hau-qua-don-dau-lan-cuoi";
const KHOA_DA_BAO = "thien-hau-qua-don-dau-da-bao";
const KHOA_CHO = "thien-hau-qua-don-dau-cho";
const NHAC_LAI = 24 * 3600 * 1000; // Khách tắt đi thì một ngày sau mới hiện lại
const ZALO = "https://zalo.me/3788256104237241918";

const doc = (kho: "localStorage" | "sessionStorage", khoa: string) => {
  try {
    return window[kho].getItem(khoa);
  } catch {
    return null;
  }
};
const ghi = (
  kho: "localStorage" | "sessionStorage",
  khoa: string,
  gt: string | null,
) => {
  try {
    if (gt === null) window[kho].removeItem(khoa);
    else window[kho].setItem(khoa, gt);
  } catch {
    // Trình duyệt chặn lưu thì popup có thể hiện lại, không sao
  }
};

export default function QuaDonDauPopup() {
  const [qua, setQua] = useState<Extract<QuaDonDau, { giam: number }> | null>(
    null,
  );
  const [mo, setMo] = useState(false);
  const hop = useRef<HTMLDialogElement>(null);
  const duongDan = usePathname();
  const router = useRouter();
  // Không chen vào lúc khách đang đăng nhập hay thanh toán
  const chan = /^\/(login|admin|auth)/.test(duongDan);
  const dangThanhToan = duongDan.startsWith("/checkout");

  useEffect(() => {
    if (chan) return;
    let huy = false;
    fetch("/api/toi/qua-don-dau", { cache: "no-store" })
      .then((r) => r.json())
      .then((q: QuaDonDau) => {
        if (huy || !("giam" in q)) return;
        const hien =
          q.trangThai === "chua-dang-nhap"
            ? !dangThanhToan &&
              Date.now() - Number(doc("localStorage", KHOA_MOI) || 0) > NHAC_LAI
            : q.trangThai === "duoc-nhan"
              ? !doc("localStorage", KHOA_DA_BAO)
              : !!doc("sessionStorage", KHOA_CHO);
        if (!hien) return;
        setQua(q);
        setMo(true);
      })
      .catch(() => {});
    return () => {
      huy = true;
    };
    // Chỉ xem lại khi vào hoặc rời trang đăng nhập, không phải mỗi lần đổi trang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chan]);

  useEffect(() => {
    if (!mo) return;
    hop.current?.showModal();
    hop.current?.focus(); // Chọn cả khung, không viền đậm một nút nào
  }, [mo]);

  if (!mo || !qua) return null;

  const dong = () => {
    if (qua.trangThai === "chua-dang-nhap")
      ghi("localStorage", KHOA_MOI, String(Date.now()));
    else {
      if (qua.trangThai === "duoc-nhan") ghi("localStorage", KHOA_DA_BAO, "1");
      ghi("sessionStorage", KHOA_CHO, null);
    }
    setMo(false);
  };
  const dangNhap = () => {
    dong();
    ghi("sessionStorage", KHOA_CHO, "1");
    router.push(`/login?qua=1&redirect=${encodeURIComponent(duongDan)}`);
  };

  const daDat = qua.trangThai === "da-dat";
  const nhanRoi = qua.trangThai === "duoc-nhan";

  return (
    <dialog
      ref={hop}
      tabIndex={-1}
      onClose={dong}
      onClick={(e) => e.target === hop.current && hop.current?.close()}
      aria-labelledby="qua-don-dau"
      className="m-auto w-[calc(100%-2rem)] max-w-sm overflow-visible bg-transparent p-0 outline-none backdrop:bg-blue-950/60"
    >
      <div className="relative">
        {daDat ? (
          <div className="rounded-3xl bg-blue-800 px-7 pb-8 pt-14 text-center text-white">
            <h2 id="qua-don-dau" className="text-2xl font-bold">
              Số này đã đặt hàng trên web
            </h2>
            <p className="mt-3">
              Mã giảm chỉ dành cho đơn đầu tiên. Bạn vẫn được miễn phí giao hàng
              cho đơn từ 99.000đ.
            </p>
            <button
              type="button"
              onClick={() => hop.current?.close()}
              className="mt-6 min-h-12 w-full rounded-xl bg-white font-bold text-blue-800 hover:bg-blue-50"
            >
              Tiếp tục mua hàng
            </button>
          </div>
        ) : (
          <>
            {/* Nửa trên của phiếu quà, hai góc dưới khoét tròn như vé xé */}
            <div
              className="rounded-t-3xl bg-blue-800 px-6 pb-9 pt-8 text-center text-white"
              style={{
                mask: "radial-gradient(circle 14px at 0 100%, #0000 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 14px at 100% 100%, #0000 98%, #000) right / 51% 100% no-repeat",
              }}
            >
              <img
                src="/trang-chu/logo-trang.webp"
                alt="Nhà Thuốc Thiên Hậu"
                className="mx-auto h-11 w-auto"
              />
              <h2 id="qua-don-dau" className="mt-6">
                <span className="block text-lg font-semibold">
                  {nhanRoi
                    ? "Bạn đã nhận mã thành công"
                    : "Đơn online đầu tiên giảm"}
                </span>
                <span className="mt-1 block text-[3.5rem] font-bold leading-none tracking-tight tabular-nums">
                  {formatPrice(qua.giam)}đ
                </span>
              </h2>
              <p className="mt-4 text-lg">
                {nhanRoi ? "Dùng cho" : "Cho"} đơn từ {formatPrice(qua.toiThieu)}đ
              </p>
            </div>
            <div
              className="relative rounded-b-3xl bg-white px-6 pb-6 pt-7 text-center text-gray-900"
              style={{
                mask: "radial-gradient(circle 14px at 0 0, #0000 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 14px at 100% 0, #0000 98%, #000) right / 51% 100% no-repeat",
              }}
            >
              <span
                aria-hidden
                className="absolute inset-x-6 top-0 border-t-2 border-dashed border-blue-200"
              />
              <p>
                {nhanRoi
                  ? "Bạn không cần nhập gì, tiền giảm tự trừ khi thanh toán."
                  : "Đăng nhập bằng số điện thoại, mã sẽ tự vào tài khoản của bạn."}
              </p>
              <button
                type="button"
                onClick={nhanRoi ? () => hop.current?.close() : dangNhap}
                className="mt-5 min-h-12 w-full rounded-xl bg-action px-4 text-lg font-bold text-white hover:bg-action-dark"
              >
                {nhanRoi ? "Mua hàng ngay" : "Đăng nhập nhận mã"}
              </button>
              {!nhanRoi && (
                <div className="mt-2 flex items-center justify-center gap-6">
                  <button
                    type="button"
                    onClick={() => hop.current?.close()}
                    className="min-h-11 font-semibold text-gray-600 hover:text-gray-900"
                  >
                    Để sau
                  </button>
                  <a
                    href={ZALO}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center font-semibold text-action hover:underline"
                  >
                    Nhắn Zalo nhà thuốc
                  </a>
                </div>
              )}
            </div>
          </>
        )}
        <button
          type="button"
          onClick={() => hop.current?.close()}
          aria-label="Đóng"
          className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/15"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
