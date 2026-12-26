"use client";
import { useRouter } from "next/navigation";
import { KHOA_LUU_MA, MA_DON_DAU } from "@/lib/ma-don-dau";

export default function NutNhanMa() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        try {
          localStorage.setItem(KHOA_LUU_MA, MA_DON_DAU);
        } catch {
          // Trình duyệt không cho lưu thì khách tự nhập mã khi thanh toán
        }
        router.push("/");
      }}
      className="min-h-12 w-full rounded-xl bg-action px-6 font-bold text-white hover:bg-action-dark sm:w-auto"
    >
      Nhận mã và chọn hàng
    </button>
  );
}
