import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
// Import CartProvider
import { CartProvider } from "@/context/CartContext";
import KhungWeb from "@/components/KhungWeb";
import Header from "@/components/Header";
import MobileBottomNav from "@/components/MobileBottomNav";
import Footer from "@/components/Footer";
import LiveChat from "@/components/LiveChat";
import PageLoader from "@/components/PageLoader";
import PurchaseChannelBanner from "@/components/PurchaseChannelBanner";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: {
    default: "Nhà Thuốc Thiên Hậu",
    template: "%s | Nhà Thuốc Thiên Hậu",
  },
  description:
    "Nhà Thuốc Thiên Hậu cung cấp thuốc chính hãng, thực phẩm bảo vệ sức khỏe và dược mỹ phẩm chất lượng.",
  keywords: [
    "Nhà Thuốc Thiên Hậu",
    "nhà thuốc Thiên Hậu",
    "thuốc chính hãng",
    "mua thuốc online",
  ],
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "Nhà Thuốc Thiên Hậu",
    title: "Nhà Thuốc Thiên Hậu",
    description:
      "Thuốc chính hãng, thực phẩm bảo vệ sức khỏe và dược mỹ phẩm chất lượng.",
  },
  icons: {
    icon: "/logo-thienhau-tab.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body suppressHydrationWarning={true}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Pharmacy",
              name: "Nhà Thuốc Thiên Hậu",
              url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
              description:
                "Nhà Thuốc Thiên Hậu cung cấp thuốc chính hãng và các sản phẩm chăm sóc sức khỏe.",
            }),
          }}
        />
        {/* CartProvider bọc toàn bộ nội dung để chia sẻ dữ liệu Giỏ hàng */}
        <CartProvider>
          <Suspense fallback={null}>
            <PageLoader />
          </Suspense>
          <KhungWeb
            dau={
              <>
                <PurchaseChannelBanner />
                <Header />
              </>
            }
            cuoi={
              <>
                <MobileBottomNav />
                <LiveChat />
                <Footer />
              </>
            }
          >
            {children}
          </KhungWeb>
        </CartProvider>
      </body>
    </html>
  );
}
