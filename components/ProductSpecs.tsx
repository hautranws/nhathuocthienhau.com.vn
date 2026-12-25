import React from "react";

export default function ProductSpecs({ product }: { product: any }) {
  const dong: [string, React.ReactNode][] = [
    [
      "Danh mục",
      [product.category, product.sub_category].filter(Boolean).join(", "),
    ],
    ["Thương hiệu", product.brand],
    ["Số đăng ký", product.registration_no],
    ["Dạng bào chế", product.dosage_form],
    ["Quy cách", product.specification || product.unit],
    ["Thành phần", product.ingredients],
    ["Nhà sản xuất", product.manufacturer],
    ["Nước sản xuất", product.origin],
    ["Hạn sử dụng", product.expiry],
  ];
  const congBo =
    typeof product.certificate_url === "string" &&
    /^https?:\/\//.test(product.certificate_url)
      ? product.certificate_url
      : null;

  return (
    <section className="rounded-2xl bg-nen p-4 md:p-6">
      <h2 className="text-lg font-bold text-brand md:text-xl">
        Thông tin sản phẩm
      </h2>
      <dl className="mt-3 divide-y divide-gray-100 text-sm md:text-base">
        {dong
          .filter(([, giaTri]) => giaTri)
          .map(([ten, giaTri]) => (
            <div
              key={ten}
              className="grid grid-cols-[110px_1fr] gap-3 py-3 md:grid-cols-[170px_1fr]"
            >
              <dt className="text-gray-600">{ten}</dt>
              <dd className="whitespace-pre-line leading-relaxed text-gray-900">
                {giaTri}
              </dd>
            </div>
          ))}
      </dl>
      {congBo && (
        <a
          href={congBo}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-sm font-semibold text-action hover:underline"
        >
          Xem giấy công bố sản phẩm
        </a>
      )}
    </section>
  );
}
