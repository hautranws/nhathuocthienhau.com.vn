import React from "react";

// Cờ nhỏ + tên nước xuất xứ ở góc thẻ sản phẩm.
// Vẽ bằng SVG vì Windows không hiện được emoji lá cờ.

const NGANG = (a: string, b: string, c: string) => (
  <>
    <rect width="18" height="4" fill={a} />
    <rect y="4" width="18" height="4" fill={b} />
    <rect y="8" width="18" height="4" fill={c} />
  </>
);
const DOC = (a: string, b: string, c: string) => (
  <>
    <rect width="6" height="12" fill={a} />
    <rect x="6" width="6" height="12" fill={b} />
    <rect x="12" width="6" height="12" fill={c} />
  </>
);

const NUOC: { khop: RegExp; ten: string; co?: React.ReactNode }[] = [
  {
    khop: /vi[eệ]t ?nam/i,
    ten: "Việt Nam",
    co: (
      <>
        <rect width="18" height="12" fill="#da251d" />
        <path
          d="M9 2.4l.85 2.6h2.75l-2.2 1.6.83 2.6L9 7.6 6.77 9.2l.83-2.6L5.4 5h2.75z"
          fill="#ff0"
        />
      </>
    ),
  },
  {
    khop: /ph[aá]p|france/i,
    ten: "Pháp",
    co: DOC("#0055a4", "#fff", "#ef4135"),
  },
  {
    khop: /[yý]\b|italy|italia/i,
    ten: "Ý",
    co: DOC("#009246", "#fff", "#ce2b37"),
  },
  { khop: /đ[uứ]c|germany/i, ten: "Đức", co: NGANG("#000", "#d00", "#ffce00") },
  {
    khop: /nh[aậ]t|japan/i,
    ten: "Nhật Bản",
    co: (
      <>
        <rect width="18" height="12" fill="#fff" />
        <circle cx="9" cy="6" r="3.4" fill="#bc002d" />
      </>
    ),
  },
  {
    khop: /ba lan|poland/i,
    ten: "Ba Lan",
    co: (
      <>
        <rect width="18" height="6" fill="#fff" />
        <rect y="6" width="18" height="6" fill="#dc143c" />
      </>
    ),
  },
  {
    khop: /\bnga\b|russia/i,
    ten: "Nga",
    co: NGANG("#fff", "#0039a6", "#d52b1e"),
  },
  {
    khop: /bungari|bulgaria/i,
    ten: "Bulgaria",
    co: NGANG("#fff", "#00966e", "#d62612"),
  },
  {
    khop: /ireland|ai len/i,
    ten: "Ireland",
    co: DOC("#169b62", "#fff", "#ff883e"),
  },
  {
    khop: /b[iỉ]\b|belgium/i,
    ten: "Bỉ",
    co: DOC("#000", "#fae042", "#ed2939"),
  },
  {
    khop: /th[aá]i lan|thailand/i,
    ten: "Thái Lan",
    co: (
      <>
        <rect width="18" height="12" fill="#a51931" />
        <rect y="2" width="18" height="8" fill="#f4f5f8" />
        <rect y="4" width="18" height="4" fill="#2d2a4a" />
      </>
    ),
  },
  {
    khop: /trung qu[oố]c|china/i,
    ten: "Trung Quốc",
    co: (
      <>
        <rect width="18" height="12" fill="#de2910" />
        <path
          d="M4 1.8l.6 1.8h1.9L5 4.7l.6 1.8L4 5.4 2.4 6.5 3 4.7 1.5 3.6h1.9z"
          fill="#ffde00"
        />
      </>
    ),
  },
  { khop: /h[aà]n qu[oố]c|korea/i, ten: "Hàn Quốc" },
  { khop: /\bm[yỹ]\b|hoa k[yỳ]|\busa\b|united states/i, ten: "Mỹ" },
  { khop: /\banh\b|united kingdom|\buk\b/i, ten: "Anh" },
  { khop: /[uú]c\b|australia/i, ten: "Úc" },
  { khop: /canada/i, ten: "Canada" },
  { khop: /t[aâ]y ban nha|spain/i, ten: "Tây Ban Nha" },
  { khop: /[aấ]n đ[oộ]|india/i, ten: "Ấn Độ" },
  { khop: /th[uụ]y s[iĩ]|switzerland/i, ten: "Thụy Sĩ" },
  { khop: /malaysia/i, ten: "Malaysia" },
  { khop: /indonesia/i, ten: "Indonesia" },
];

export default function CoQuocGia({ origin }: { origin?: string | null }) {
  const chu = (origin || "").normalize("NFC").trim();
  const nuoc = chu ? NUOC.find((n) => n.khop.test(chu)) : undefined;
  // Luôn chừa một dòng để ảnh các thẻ cạnh nhau thẳng hàng
  return (
    <p className="-mt-1 mb-1.5 flex h-5 items-center gap-1.5 text-xs text-gray-600">
      {nuoc?.co && (
        <svg
          viewBox="0 0 18 12"
          aria-hidden
          className="h-3 w-[18px] shrink-0 rounded-[2px] ring-1 ring-black/10"
        >
          {nuoc.co}
        </svg>
      )}
      {nuoc?.ten}
    </p>
  );
}
