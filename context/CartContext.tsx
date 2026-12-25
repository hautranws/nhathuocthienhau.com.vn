"use client";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { parsePrice } from "@/lib/format-price";
import { anhSanPham } from "@/lib/san-pham";

export type CartItem = {
  key: string; // mã dòng = id + đơn vị (cùng sản phẩm nhưng khác Vỉ/Hộp là 2 dòng)
  id: number;
  title: string;
  price: number;
  unit: string;
  quantity: number;
  img: string;
};

type CartContextType = {
  cart: CartItem[];
  addToCart: (product: any) => void;
  removeFromCart: (key: string) => void;
  updateQuantity: (key: string, newQuantity: number) => void;
  dongBoGia: () => Promise<string[]>;
  totalItems: number;
  totalPrice: number;
  cartHighlight: boolean;
};

const CartContext = createContext<CartContextType | undefined>(undefined);
const taoMa = (id: number | string, unit: string) => `${id}::${unit}`;

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [daDoc, setDaDoc] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [cartHighlight, setCartHighlight] = useState(false);
  const toastTimer = useRef<number | undefined>(undefined);
  const highlightTimer = useRef<number | undefined>(undefined);
  const cartRef = useRef<CartItem[]>([]);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  // 1. Hồi phục giỏ hàng (kể cả giỏ lưu theo kiểu cũ, chưa có đơn vị)
  useEffect(() => {
    try {
      const cu = JSON.parse(localStorage.getItem("pharmaCart") || "[]");
      if (Array.isArray(cu)) {
        setCart(
          cu
            .filter((i) => i && Number(i.id) > 0)
            .map((i) => {
              const unit = typeof i.unit === "string" ? i.unit : "";
              return {
                key: taoMa(i.id, unit),
                id: Number(i.id),
                title: i.title || "Sản phẩm",
                price: parsePrice(i.price),
                unit,
                quantity: Math.max(1, Number(i.quantity) || 1),
                img: anhSanPham(i.id),
              };
            }),
        );
      }
    } catch (e) {
      console.error("Lỗi đọc giỏ hàng cũ", e);
    }
    setDaDoc(true);
  }, []);

  // 2. Lưu giỏ hàng (chỉ sau khi đã đọc xong, tránh ghi đè giỏ cũ bằng giỏ rỗng)
  useEffect(() => {
    if (!daDoc) return;
    try {
      localStorage.setItem("pharmaCart", JSON.stringify(cart));
    } catch (e) {
      console.error("Không lưu được giỏ hàng", e);
    }
  }, [cart, daDoc]);

  const addToCart = useCallback((product: any) => {
    const them = Math.max(1, Number(product.quantity) || 1);
    const unit = String(product.unit || "").trim();
    const key = taoMa(product.id, unit);
    const price = parsePrice(product.price);

    setCart((prev) =>
      prev.some((i) => i.key === key)
        ? prev.map((i) =>
            i.key === key ? { ...i, price, quantity: i.quantity + them } : i,
          )
        : [
            ...prev,
            {
              key,
              id: Number(product.id),
              title: product.title || product.name || "Sản phẩm",
              price,
              unit,
              quantity: them,
              img: anhSanPham(product.id),
            },
          ],
    );

    setToastVisible(true);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastVisible(false), 3500);

    setCartHighlight(true);
    window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(
      () => setCartHighlight(false),
      1200,
    );
  }, []);

  const updateQuantity = useCallback((key: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    setCart((prev) =>
      prev.map((i) => (i.key === key ? { ...i, quantity: newQuantity } : i)),
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  // Cập nhật giá mới nhất cho giỏ. Trả về các thông báo để hiện cho khách.
  const dongBoGia = useCallback(async () => {
    const hienTai = cartRef.current;
    if (hienTai.length === 0) return [];
    const ids = Array.from(new Set(hienTai.map((i) => i.id))).join(",");
    const res = await fetch(`/api/gia?ids=${ids}`, { cache: "no-store" });
    if (!res.ok) return [];
    const { products } = await res.json();
    const theoId = new Map<number, any>(products.map((p: any) => [p.id, p]));

    const thongBao: string[] = [];
    const moi = new Map<string, CartItem>();
    for (const item of hienTai) {
      const p = theoId.get(item.id);
      if (!p || p.het_hang) {
        thongBao.push(`${item.title} đã hết hàng nên được bỏ khỏi giỏ.`);
        continue;
      }
      const gia =
        p.gia.find((g: any) => g.unit === item.unit) ||
        p.gia.find((g: any) => !item.unit && g.price === item.price) ||
        p.gia[0];
      if (gia.price !== item.price) {
        thongBao.push(
          `${item.title}: giá mới ${gia.price.toLocaleString("vi-VN")}đ/${gia.unit}.`,
        );
      }
      const key = taoMa(item.id, gia.unit);
      const trung = moi.get(key);
      moi.set(key, {
        ...item,
        key,
        unit: gia.unit,
        price: gia.price,
        quantity: item.quantity + (trung?.quantity || 0),
      });
    }
    setCart(Array.from(moi.values()));
    return thongBao;
  }, []);

  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        dongBoGia,
        totalItems,
        totalPrice,
        cartHighlight,
      }}
    >
      {children}

      <div
        role="status"
        inert={!toastVisible}
        className={`fixed inset-x-3 bottom-24 z-[9999] mx-auto max-w-sm transition-all duration-300 motion-reduce:transition-none md:inset-x-auto md:bottom-6 md:left-6 md:mx-0 ${
          toastVisible
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-lg">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
            <Check size={18} aria-hidden />
          </span>
          <p className="flex-1 text-sm font-semibold text-gray-900">
            {toastVisible ? "Đã thêm vào giỏ hàng" : ""}
          </p>
          <Link
            href="/checkout"
            onClick={() => setToastVisible(false)}
            className="whitespace-nowrap text-sm font-semibold text-blue-700 hover:underline"
          >
            Xem giỏ hàng
          </Link>
        </div>
      </div>
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider");
  return context;
}
