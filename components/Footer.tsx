import React from "react";
import Link from "next/link";
import { LIEN_HE } from "@/constants/trang-chu";

const COT = [
  {
    ten: "Về Thiên Hậu",
    muc: [
      { ten: "Giới thiệu chung", href: "/thong-tin/gioi-thieu" },
      { ten: "Hệ thống nhà thuốc", href: "/he-thong-nha-thuoc" },
      { ten: "Giấy phép kinh doanh", href: "/thong-tin/giay-phep" },
      { ten: "Quy chế hoạt động", href: "/thong-tin/quy-che" },
      { ten: "Chính sách bảo mật", href: "/thong-tin/bao-mat" },
    ],
  },
  {
    ten: "Danh mục",
    muc: [
      { ten: "Thực phẩm chức năng", href: "/category/Thực phẩm chức năng" },
      { ten: "Dược mỹ phẩm", href: "/category/Dược mỹ phẩm" },
      { ten: "Chăm sóc cá nhân", href: "/category/Chăm sóc cá nhân" },
      { ten: "Thuốc", href: "/category/Thuốc" },
      { ten: "Thiết bị y tế", href: "/category/Thiết bị y tế" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-12 bg-white pb-20 pt-10 text-gray-700 md:pb-8">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {COT.map((cot) => (
            <div key={cot.ten}>
              <h3 className="font-bold text-brand">{cot.ten}</h3>
              <ul className="mt-3 text-sm">
                {cot.muc.map((m) => (
                  <li key={m.ten}>
                    <Link
                      href={m.href}
                      className="inline-block py-1.5 hover:text-action hover:underline"
                    >
                      {m.ten}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="font-bold text-brand">Liên hệ</h3>
            <ul className="mt-3 text-sm">
              <li>
                <a
                  href={`tel:${LIEN_HE.dienThoai}`}
                  className="inline-block py-1.5 hover:text-action"
                >
                  Gọi mua hàng
                  <span className="block text-lg font-bold text-action">
                    {LIEN_HE.dienThoaiHien}
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={LIEN_HE.zalo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block py-1.5 hover:text-action hover:underline"
                >
                  Chat Zalo với dược sĩ
                </a>
              </li>
              <li>
                <a
                  href="https://zalo.me/0988991837"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block py-1.5 hover:text-action hover:underline"
                >
                  Góp ý, khiếu nại
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-brand">Chứng nhận</h3>
            <div className="mt-3 space-y-3">
              <a
                href="http://online.gov.vn/Home/WebDetails/139108"
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="block w-36"
              >
                <img
                  src="/bct-logo.png"
                  alt="Đã thông báo Bộ Công Thương"
                  loading="lazy"
                  className="h-auto w-full"
                />
              </a>
              <a
                href="https://www.dmca.com/Protection/Status.aspx?ID=19994d8b-b465-4526-97c3-27f4399fd298"
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="block w-24"
              >
                <img
                  src="https://images.dmca.com/Badges/dmca-badge-w100-5x1-01.png?ID=19994d8b-b465-4526-97c3-27f4399fd298"
                  alt="DMCA.com Protection Status"
                  loading="lazy"
                  className="h-auto w-full"
                />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-1 border-t border-gray-200 pt-6 text-xs leading-5 text-gray-600">
          <p className="text-sm font-semibold text-gray-900">
            © {new Date().getFullYear()} Hộ kinh doanh nhà thuốc Thiên Hậu 1. Chủ
            sở hữu Phạm Anh Thư
          </p>
          <p>
            Địa chỉ: Số 130 đường Tây Hòa Khu Phố 1 Phước Long A Thành phố Thủ
            Đức, Thành phố Hồ Chí Minh
          </p>
          <p>MST: 8127931501-001</p>
        </div>
      </div>
    </footer>
  );
}
