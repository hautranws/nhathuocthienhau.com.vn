import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Ảnh đơn thuốc là thông tin sức khỏe nên kho ảnh để riêng tư.
// Mỗi lần xem, máy chủ cấp một đường link sống 1 giờ. CHỈ dùng ở máy chủ.
export const KHO_DON_THUOC = "prescriptions";

export async function kemLinkAnh<T extends { image_url: string | null }>(
  ds: T[],
) {
  return Promise.all(
    ds.map(async (d) => {
      // Đơn mới lưu tên file, đơn cũ lưu cả đường link công khai
      const ten = decodeURIComponent(
        (d.image_url || "").split(`/${KHO_DON_THUOC}/`).pop() || "",
      );
      if (!ten) return { ...d, image_url: "" };
      const { data } = await supabaseAdmin.storage
        .from(KHO_DON_THUOC)
        .createSignedUrl(ten, 3600);
      return { ...d, image_url: data?.signedUrl || "" };
    }),
  );
}
