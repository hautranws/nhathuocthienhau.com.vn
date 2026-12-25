// components/header/constants.ts
import {
  TPCN_DATA,
  DMP_DATA,
  CSCN_DATA,
  TBYT_DATA,
  THUOC_DATA,
} from "../data";

export const TOP_SEARCHES = [
  "Omega 3",
  "Canxi",
  "Dung dịch vệ sinh",
  "Sữa rửa mặt",
  "Thuốc nhỏ mắt",
  "Kẽm",
  "Kem chống nắng",
  "Men vi sinh",
  "Vitamin C",
  "Bổ não",
];

export const NAV_ITEMS = [
  {
    id: "TPCN",
    label: "Thực phẩm chức năng",
    href: "/category/Thực phẩm chức năng",
    data: TPCN_DATA,
  },
  {
    id: "DMP",
    label: "Dược mỹ phẩm",
    href: "/category/Dược mỹ phẩm",
    data: DMP_DATA,
  },
  {
    id: "THUOC",
    label: "Thuốc",
    href: "/category/Thuốc",
    data: THUOC_DATA,
  },
  {
    id: "CSCN",
    label: "Chăm sóc cá nhân",
    href: "/category/Chăm sóc cá nhân",
    data: CSCN_DATA,
  },
  {
    id: "TBYT",
    label: "Thiết bị y tế",
    href: "/category/Thiết bị y tế",
    data: TBYT_DATA,
  },
];
