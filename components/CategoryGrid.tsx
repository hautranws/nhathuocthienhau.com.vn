import React from "react";
import Link from "next/link";
import {
  Brain,
  Flower2,
  HeartPulse,
  Leaf,
  Pill,
  Salad,
  Scale,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";

// Danh sách danh mục nổi bật (Cập nhật theo hình ảnh yêu cầu)
const categories = [
  {
    id: 1,
    name: "Thần kinh",
    icon: Brain,
    href: "/category/Thực phẩm chức năng?group=ThanKinh",
  },
  {
    id: 2,
    name: "Vitamin & Khoáng chất",
    icon: Pill,
    href: "/category/Thực phẩm chức năng?group=Vitamin",
  },
  {
    id: 3,
    name: "Sức khoẻ tim mạch",
    icon: HeartPulse,
    href: "/category/Thực phẩm chức năng?group=TimMach",
  },
  {
    id: 4,
    name: "Tăng sức đề kháng",
    icon: ShieldCheck,
    href: "/category/Thực phẩm chức năng?group=HoTro&sub=TangDeKhang",
  },
  {
    id: 5,
    name: "Hỗ trợ tiêu hóa",
    icon: Leaf,
    href: "/category/Thực phẩm chức năng?group=TieuHoa",
  },
  {
    id: 6,
    name: "Sinh lý - Nội tiết tố",
    icon: Scale,
    href: "/category/Thực phẩm chức năng?group=SinhLy",
  },
  {
    id: 7,
    name: "Dinh dưỡng",
    icon: Salad,
    href: "/category/Thực phẩm chức năng?group=DinhDuong",
  },
  {
    id: 8,
    name: "Hỗ trợ điều trị",
    icon: Stethoscope,
    href: "/category/Thực phẩm chức năng?group=HoTro",
  },
  {
    id: 9,
    name: "Giải pháp làn da",
    icon: Sparkles,
    href: "/category/Dược mỹ phẩm?group=ChamSocDaMat&sub=GiaiPhapChoTungTinhTrangDa",
  },
  {
    id: 10,
    name: "Chăm sóc da mặt",
    icon: Smile,
    href: "/category/Dược mỹ phẩm?group=ChamSocDaMat",
  },
  {
    id: 11,
    name: "Hỗ trợ làm đẹp",
    icon: Flower2,
    href: "/category/Thực phẩm chức năng?group=LamDep",
  },
  {
    id: 12,
    name: "Hỗ trợ tình dục",
    icon: Users,
    href: "/category/Thực phẩm chức năng?group=SinhLy&sub=HoTroTinhDuc",
  },
];

export default function CategoryGrid() {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold text-brand md:mb-4 md:text-2xl">
        Danh mục nổi bật
      </h2>
      <ul className="grid grid-cols-3 gap-2 md:grid-cols-4 md:gap-3 lg:grid-cols-6">
        {categories.map(({ id, name, href, icon: Icon }) => (
          <li key={id}>
            <Link
              href={href}
              className="flex h-full flex-col items-center rounded-xl bg-white px-2 py-4 text-center transition-shadow hover:shadow-md"
            >
              <Icon
                size={32}
                strokeWidth={1.5}
                className="text-action"
                aria-hidden
              />
              <span className="mt-2.5 text-xs font-semibold leading-4 text-gray-900 md:text-sm">
                {name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
