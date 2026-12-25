// Trạng thái đơn hàng, dùng chung cho Admin và trang "Đơn hàng của tôi"
export const TRANG_THAI_DON = [
  { id: "pending", ten: "Chờ xử lý", mau: "bg-amber-100 text-amber-800" },
  { id: "paid", ten: "Đã trả tiền, chờ giao", mau: "bg-blue-100 text-blue-800" },
  { id: "shipping", ten: "Đang giao", mau: "bg-blue-100 text-blue-800" },
  { id: "completed", ten: "Đã giao", mau: "bg-green-100 text-green-800" },
  { id: "cancelled", ten: "Đã hủy", mau: "bg-gray-200 text-gray-700" },
  { id: "returned", ten: "Trả hàng", mau: "bg-gray-200 text-gray-700" },
];

// Đơn cũ dùng chữ "failed" cho đơn hủy
export const trangThaiDon = (id?: string | null) =>
  TRANG_THAI_DON.find((t) => t.id === (id === "failed" ? "cancelled" : id)) ||
  TRANG_THAI_DON[0];
