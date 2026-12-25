// ============================================================
// NỘI DUNG TRANG CHỦ
// Muốn đổi sản phẩm đẩy bán, đổi chữ, đổi link: chỉ sửa file này.
//
// Số trong "sanPham" là mã sản phẩm. Lấy ở cuối đường link sản phẩm,
// ví dụ nhathuocthienhau.com.vn/product/1139 -> mã là 1139.
// Món đang hết hàng sẽ tự ẩn, có hàng lại tự hiện.
// Thuốc kê đơn cũng tự ẩn khỏi banner và các khung này.
// ============================================================

export interface LinhVuc {
  id: string; // chữ không dấu, không trùng nhau
  ten: string;
  moTa?: string;
  href: string; // nút "Xem tất cả" dẫn tới đâu
  sanPham: number[]; // xếp theo thứ tự muốn hiện
}

export const LINH_VUC: LinhVuc[] = [
  {
    id: "bo-nao",
    ten: "Bổ não, giấc ngủ",
    moTa: "Viên uống hỗ trợ tuần hoàn não và giấc ngủ.",
    href: "/category/Thực phẩm chức năng?group=ThanKinh",
    sanPham: [31, 27, 1608, 1114, 1237, 1810, 32],
  },
  {
    id: "xuong-khop",
    ten: "Xương khớp, canxi",
    moTa: "Canxi, glucosamin cho người đau mỏi, người lớn tuổi.",
    href: "/category/Thực phẩm chức năng?group=HoTro&sub=CoXuongKhop",
    sanPham: [797, 1139, 1814, 1137, 1148, 1136, 1828],
  },
  {
    id: "gan-tieu-hoa",
    ten: "Gan, tiêu hóa",
    moTa: "Dành cho người hay uống rượu bia, đầy bụng, khó tiêu.",
    href: "/category/Thực phẩm chức năng?group=TieuHoa",
    sanPham: [826, 820, 1377, 1040, 40, 41, 1806, 1363],
  },
  {
    id: "de-khang",
    ten: "Tăng đề kháng, bồi bổ",
    moTa: "Yến, sữa, viên sủi cho người mệt mỏi, mới ốm dậy.",
    href: "/category/Thực phẩm chức năng?group=TangCuong&sub=TangSucDeKhang",
    sanPham: [207, 217, 216, 214, 211, 219],
  },
  {
    id: "dep-da-noi-tiet",
    ten: "Đẹp da, tóc, nội tiết",
    moTa: "Chăm da, tóc và cân bằng nội tiết từ bên trong.",
    href: "/category/Thực phẩm chức năng?group=LamDep",
    sanPham: [1776, 80, 97, 78, 1655, 88, 87],
  },
  {
    id: "me-va-be",
    ten: "Mẹ và bé",
    href: "/search?q=trẻ em",
    sanPham: [46, 25, 24, 213, 1826, 1067, 118],
  },
  {
    id: "bo-mat",
    ten: "Bổ mắt, dầu cá omega",
    href: "/category/Thực phẩm chức năng?group=Vitamin&sub=DauCa",
    sanPham: [1149, 1155, 95, 795, 1147],
  },
  {
    id: "thiet-bi",
    ten: "Theo dõi sức khỏe tại nhà",
    href: "/category/Thiết bị y tế?group=DungCuTheoDoi",
    sanPham: [111, 112, 114, 117, 116, 150],
  },
  {
    id: "cham-soc-da",
    ten: "Chăm sóc da, vết thương",
    href: "/category/Dược mỹ phẩm",
    sanPham: [970, 254, 272, 270, 122, 1541],
  },
];

// ===== CHƯƠNG TRÌNH LỚN ĐẦU TRANG =====
// Khi có sản phẩm giảm giá (đặt ở Admin > Flash Sale), banner tự đổi dòng chữ
// thành "Giảm đến ...%" theo mức giảm thật cao nhất.
export const CHIEN_DICH = {
  hien: true, // false = tắt banner lễ hội
  dong1: "Chào",
  dong2: "2027",
  moTa: "Thực phẩm chức năng, dược mỹ phẩm",
  khiChuaGiam:
    "Mua thuốc, đồ bồi bổ cho cả nhà. Freeship toàn quốc đơn từ 99K.",
  nut: "Mua ngay",
};

// Khối nổi bật dưới banner. Chưa có Flash Sale thì hiện các món này;
// có Flash Sale thì khung tự đổi thành "Giá tốt trong giờ" kèm đồng hồ đếm ngược.
export const KHUNG_NOI_BAT = {
  tieuDe: "Sắm khỏe đón năm mới",
  moTa: "Yến, canxi, vitamin và máy đo huyết áp cho cả nhà.",
  sanPham: [217, 1139, 31, 1814, 111, 207, 820, 1155, 219, 97],
};

// ===== CÁC HÃNG CÓ TẠI NHÀ THUỐC =====
// tuKhoa: chữ có trong tên sản phẩm của thương hiệu đó.
// sanPham: mã sản phẩm lấy ảnh đại diện.
export interface ThuongHieu {
  ten: string;
  tuKhoa: string;
  sanPham: number;
}
export const THUONG_HIEU: ThuongHieu[] = [
  { ten: "Omron", tuKhoa: "Omron", sanPham: 111 },
  { ten: "Ensure", tuKhoa: "Ensure", sanPham: 219 },
  { ten: "Kirkland", tuKhoa: "Kirkland", sanPham: 1814 },
  { ten: "Bepanthen", tuKhoa: "Bepanthen", sanPham: 970 },
  { ten: "Cetaphil", tuKhoa: "Cetaphil", sanPham: 325 },
  { ten: "CeraVe", tuKhoa: "CeraVe", sanPham: 326 },
  { ten: "Vitabiotics", tuKhoa: "Vitabiotics", sanPham: 1052 },
  { ten: "Sensodyne", tuKhoa: "Sensodyne", sanPham: 107 },
  { ten: "Listerine", tuKhoa: "Listerine", sanPham: 337 },
  { ten: "Bioderma", tuKhoa: "Bioderma", sanPham: 1795 },
  { ten: "Sinocare", tuKhoa: "Sinocare", sanPham: 112 },
  { ten: "Nacurgo", tuKhoa: "Nacurgo", sanPham: 122 },
];

export interface BannerTrangChu {
  tieuDe: string;
  moTa?: string;
  nut: string;
  href: string;
  sanPham: number[]; // 1 đến 3 mã, nên chọn món có ảnh nền trắng
  mau?: string; // màu nền banner, một màu nhạt
}

export const BANNERS: BannerTrangChu[] = [
  {
    tieuDe: "Bổ sung canxi, chăm sóc xương khớp",
    moTa: "Dược sĩ tư vấn chọn loại phù hợp với bạn",
    nut: "Xem sản phẩm",
    href: "#xuong-khop",
    sanPham: [1139, 1814, 797],
    mau: "#e0edfd",
  },
  {
    tieuDe: "Ngủ ngon hơn, đầu óc minh mẫn",
    moTa: "Viên uống hỗ trợ giấc ngủ và tuần hoàn não",
    nut: "Xem sản phẩm",
    href: "#bo-nao",
    sanPham: [1237, 27, 1114],
    mau: "#d8f3e8",
  },
  {
    tieuDe: "Chăm sóc gan và hệ tiêu hóa",
    moTa: "Sản phẩm hỗ trợ cho người hay đầy bụng, khó tiêu",
    nut: "Xem sản phẩm",
    href: "#gan-tieu-hoa",
    sanPham: [820, 1377, 1040],
    mau: "#e0edfd",
  },
];

// Dải banner động nằm giữa trang
export const BANNERS_GIUA: BannerTrangChu[] = [
  {
    tieuDe: "Theo dõi huyết áp, đường huyết tại nhà",
    moTa: "Máy đo huyết áp, máy đo đường huyết, máy xông khí dung",
    nut: "Xem thiết bị",
    href: "#thiet-bi",
    sanPham: [111, 114],
    mau: "#d8f3e8",
  },
  {
    tieuDe: "Bổ sung sắt, kẽm, vitamin cho bé",
    moTa: "Dạng ống và siro, dễ cho bé uống",
    nut: "Xem sản phẩm",
    href: "#me-va-be",
    sanPham: [46, 25],
    mau: "#fff3cf",
  },
  {
    tieuDe: "Đẹp da, chắc tóc từ bên trong",
    moTa: "Viên uống hỗ trợ da, tóc và nội tiết",
    nut: "Xem sản phẩm",
    href: "#dep-da-noi-tiet",
    sanPham: [1776, 97],
    mau: "#e0edfd",
  },
];

// true  = hiện thêm banner đã tải lên ở trang Admin > Banner (đứng sau các banner trên)
// false = chỉ hiện các banner trên
export const HIEN_BANNER_ADMIN = false;

export const LIEN_HE = {
  dienThoai: "0988991837",
  dienThoaiHien: "098 899 1837",
  zalo: "https://zalo.me/3788256104237241918",
};
