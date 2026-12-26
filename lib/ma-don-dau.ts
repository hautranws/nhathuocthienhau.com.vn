// Quà cho đơn đầu tiên trên web: khách đăng nhập bằng số điện thoại thì được tặng mã,
// mỗi số một lần. Mã chỉ là tên bên trong, khách không cần nhập và nhập tay cũng
// không dùng được nếu chưa đăng nhập.
// Số tiền, đơn tối thiểu, số lượt, hạn dùng: sửa ở Admin > Mã giảm giá.
export const MA_DON_DAU = "WEB20";

export type QuaDonDau =
  | { trangThai: "het" } // Mã đã tắt, hết hạn hoặc hết lượt
  | { trangThai: "khong-xet" } // Đăng nhập bằng email (nhân viên)
  | {
      trangThai: "chua-dang-nhap" | "duoc-nhan" | "da-dat";
      giam: number;
      toiThieu: number;
    };
