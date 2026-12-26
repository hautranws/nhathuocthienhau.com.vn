"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { useCart } from "@/context/CartContext";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSafeSupabaseUser, supabase } from "@/lib/supabaseClient";
import SuggestedProductsCart from "@/components/SuggestedProductsCart";
import { formatPrice } from "@/lib/format-price";
import { MA_DON_DAU, type QuaDonDau } from "@/lib/ma-don-dau";

// --- KHUNG GIỜ GIAO HÀNG (Giữ lại biến để không bị lỗi code cũ) ---
const TIME_SLOTS = [
  "08:00 - 09:00",
  "09:00 - 10:00",
  "10:00 - 11:00",
  "11:00 - 12:00",
  "13:00 - 14:00",
  "14:00 - 15:00",
  "15:00 - 16:00",
  "16:00 - 17:00",
  "17:00 - 18:00",
  "18:00 - 19:00",
  "19:00 - 20:00",
  "20:00 - 21:00",
];

export default function CheckoutPage() {
  const { cart, removeFromCart, updateQuantity, dongBoGia } = useCart();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  // --- STATE QUẢN LÝ ---
  // Mọi món trong giỏ đều được đặt (kể cả món vừa thêm ở mục mua kèm)
  const selectedItems = useMemo(() => cart.map((item) => item.key), [cart]);
  const [thongBaoGia, setThongBaoGia] = useState<string[]>([]);
  const daDongBoGia = useRef(false);
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [deliveryMethod, setDeliveryMethod] = useState<"home" | "store">(
    "home",
  );
  const [selectedStoreId, setSelectedStoreId] = useState<number>(0);

  // --- [MỚI] STATE DANH SÁCH NHÀ THUỐC TỪ DB ---
  const [pharmacyLocations, setPharmacyLocations] = useState<any[]>([]);

  // --- STATE ĐỊA CHỈ HÀNH CHÍNH ---
  const [cities, setCities] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [wards, setWards] = useState<any[]>([]);

  const [addressData, setAddressData] = useState({
    city: "",
    district: "",
    ward: "",
    specific: "",
  });

  // --- STATE USER & SAVED ADDRESS ---
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("new");
  const [formValues, setFormValues] = useState({
    fullName: "",
    phone: "",
    note: "",
  });

  // --- STATE THỜI GIAN NHẬN HÀNG ---
  const [deliveryDates, setDeliveryDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>("");
  const [shippingEstimate, setShippingEstimate] = useState<string>("");
  const [shippingMode, setShippingMode] = useState<"standard" | "express">(
    "standard",
  );
  const [expressShippingAvailable, setExpressShippingAvailable] =
    useState(false);
  const [expressShippingDistance, setExpressShippingDistance] = useState<
    number | null
  >(null);
  const [isScanningAddress, setIsScanningAddress] = useState(false);

  // --- STATE COUPON ---
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponMessage, setCouponMessage] = useState({ type: "", text: "" });
  const [discountAmount, setDiscountAmount] = useState(0);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [qua, setQua] = useState<QuaDonDau | null>(null);
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);

  // Tính tổng tiền GỐC
  const subTotal = cart
    .filter((item) => selectedItems.includes(item.key))
    .reduce((sum, item) => sum + item.price * item.quantity, 0);

  // --- LOGIC ĐỊA ĐIỂM (Đưa lên trên để tính phí Ship) ---
  const currentCityName = useMemo(() => {
    if (deliveryMethod === "store") return "";
    if (selectedAddressId !== "new") {
      const addr = savedAddresses.find(
        (a) => a.id.toString() === selectedAddressId,
      );
      return addr ? addr.full_address : "";
    }
    return addressData.city.split("|")[1] || "";
  }, [selectedAddressId, addressData.city, savedAddresses, deliveryMethod]);

  const isHCMC = useMemo(() => {
    const lowerCity = currentCityName.toLowerCase();
    return (
      lowerCity.includes("hồ chí minh") ||
      lowerCity.includes("hcm") ||
      lowerCity.includes("sài gòn")
    );
  }, [currentCityName]);

  const calculateDistanceKm = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const hasExpressShippingEligibility = useMemo(() => {
    return (
      deliveryMethod === "home" &&
      subTotal >= 300000 &&
      expressShippingAvailable
    );
  }, [deliveryMethod, subTotal, expressShippingAvailable]);

  // --- LOGIC PHÍ SHIP ---
  const shippingFee = useMemo(() => {
    if (deliveryMethod === "store") return 0;
    if (shippingMode === "express" && hasExpressShippingEligibility) return 0;
    if (subTotal >= 99000) return 0;
    return isHCMC ? 18000 : 32000;
  }, [
    deliveryMethod,
    shippingMode,
    subTotal,
    isHCMC,
    hasExpressShippingEligibility,
  ]);

  // --- INIT DATA ---
  useEffect(() => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 4; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dayName =
        i === 0
          ? "Hôm nay"
          : i === 1
            ? "Ngày mai"
            : `Thứ ${d.getDay() + 1 === 1 ? "CN" : d.getDay() + 1}`;
      const dateStr = `${dayName}, ${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
      dates.push(dateStr);
    }
    setDeliveryDates(dates);
    setSelectedDate(dates[0]);

    const fetchCities = async () => {
      try {
        const res = await fetch("https://provinces.open-api.vn/api/?depth=1");
        const data = await res.json();
        setCities(data);
      } catch (e) {
        console.error(e);
      }
    };
    fetchCities();

    const fetchStores = async () => {
      const { data } = await supabase
        .from("stores")
        .select("*")
        .eq("is_active", true);
      if (data) setPharmacyLocations(data);
    };
    fetchStores();
  }, []);

  useEffect(() => {
    if (addressData.city) {
      const fetchDistricts = async () => {
        const cityCode = addressData.city.split("|")[0];
        const res = await fetch(
          `https://provinces.open-api.vn/api/p/${cityCode}?depth=2`,
        );
        const data = await res.json();
        setDistricts(data.districts);
        setWards([]);
      };
      fetchDistricts();
    }
  }, [addressData.city]);

  useEffect(() => {
    if (addressData.district) {
      const fetchWards = async () => {
        const distCode = addressData.district.split("|")[0];
        const res = await fetch(
          `https://provinces.open-api.vn/api/d/${distCode}?depth=2`,
        );
        const data = await res.json();
        setWards(data.wards);
      };
      fetchWards();
    }
  }, [addressData.district]);

  useEffect(() => {
    if (shippingMode === "express" && !hasExpressShippingEligibility) {
      setShippingMode("standard");
    }
  }, [shippingMode, hasExpressShippingEligibility]);

  useEffect(() => {
    let isMounted = true;
    const checkExpressShipping = async () => {
      if (deliveryMethod !== "home") {
        setExpressShippingAvailable(false);
        setExpressShippingDistance(null);
        return;
      }

      const addressText =
        selectedAddressId !== "new"
          ? savedAddresses.find(
              (address: any) => address.id.toString() === selectedAddressId,
            )?.full_address || ""
          : [
              addressData.specific,
              addressData.ward.split("|")[1],
              addressData.district.split("|")[1],
              addressData.city.split("|")[1],
            ]
              .filter(Boolean)
              .join(", ");

      if (!addressText) {
        setExpressShippingAvailable(false);
        setExpressShippingDistance(null);
        return;
      }

      setIsScanningAddress(true);
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=vn&q=${encodeURIComponent(addressText)}`,
        );
        const data = await response.json();
        const targetCoords = data?.[0]
          ? { lat: Number(data[0].lat), lon: Number(data[0].lon) }
          : null;

        if (!targetCoords || pharmacyLocations.length === 0) {
          if (isMounted) {
            setExpressShippingAvailable(false);
            setExpressShippingDistance(null);
          }
          return;
        }

        const selectedDistrict =
          addressData.district.split("|")[1]?.toLowerCase() || "";
        const selectedWard =
          addressData.ward.split("|")[1]?.toLowerCase() || "";
        const selectedCity =
          addressData.city.split("|")[1]?.toLowerCase() || "";

        const nearbyStores = await Promise.all(
          pharmacyLocations.map(async (store: any) => {
            const storeText = [
              store.address,
              store.name,
              selectedCity,
              selectedDistrict,
            ]
              .filter(Boolean)
              .join(", ");
            const storeAddressText = store.address || store.name || "";
            const normalizedStoreText = storeAddressText.toLowerCase();
            const normalizedDistrict = selectedDistrict.toLowerCase();
            const normalizedWard = selectedWard.toLowerCase();
            const sameAreaFallback = Boolean(
              (normalizedDistrict &&
                normalizedStoreText.includes(normalizedDistrict)) ||
              (normalizedWard &&
                normalizedStoreText.includes(normalizedWard)) ||
              (selectedCity && normalizedStoreText.includes(selectedCity)),
            );

            let distanceKm = 99999;

            if (store.lat && store.lng) {
              distanceKm = calculateDistanceKm(
                targetCoords.lat,
                targetCoords.lon,
                Number(store.lat),
                Number(store.lng),
              );
            } else {
              try {
                const storeResponse = await fetch(
                  `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=vn&q=${encodeURIComponent(storeText)}`,
                );
                const storeData = await storeResponse.json();
                if (storeData?.[0]) {
                  const storeLat = Number(storeData[0].lat);
                  const storeLon = Number(storeData[0].lon);
                  distanceKm = calculateDistanceKm(
                    targetCoords.lat,
                    targetCoords.lon,
                    storeLat,
                    storeLon,
                  );
                }
              } catch (error) {
                distanceKm = sameAreaFallback ? 5 : 99999;
              }
            }

            return {
              ...store,
              distanceKm,
              sameAreaFallback,
            };
          }),
        );

        const eligibleStores = nearbyStores.filter(
          (store: any) => store.distanceKm <= 10 || store.sameAreaFallback,
        );

        if (isMounted) {
          setExpressShippingAvailable(eligibleStores.length > 0);
          setExpressShippingDistance(
            eligibleStores.length > 0
              ? Math.min(
                  ...eligibleStores.map((store: any) => store.distanceKm),
                )
              : null,
          );
        }
      } catch (error) {
        if (isMounted) {
          setExpressShippingAvailable(false);
          setExpressShippingDistance(null);
        }
      } finally {
        if (isMounted) setIsScanningAddress(false);
      }
    };

    const debounceTimer = window.setTimeout(() => {
      checkExpressShipping();
    }, 600);

    return () => {
      isMounted = false;
      window.clearTimeout(debounceTimer);
    };
  }, [
    deliveryMethod,
    selectedAddressId,
    addressData.city,
    addressData.district,
    addressData.ward,
    addressData.specific,
    savedAddresses,
    pharmacyLocations,
  ]);

  // Lấy lại giá mới nhất một lần khi mở trang, để đơn không bị từ chối vì giá cũ
  useEffect(() => {
    if (cart.length === 0 || daDongBoGia.current) return;
    daDongBoGia.current = true;
    dongBoGia()
      .then(setThongBaoGia)
      .catch((error) => console.warn("Không cập nhật được giá:", error));
  }, [cart.length, dongBoGia]);

  useEffect(() => {
    const fetchData = async () => {
      const user = await getSafeSupabaseUser();
      setUser(user);
      if (user) {
        const [resDiaChi, resDon] = await Promise.all([
          fetch("/api/toi/dia-chi", { cache: "no-store" }),
          fetch("/api/toi/don-hang", { cache: "no-store" }),
        ]);
        if (resDiaChi.ok) {
          setSavedAddresses((await resDiaChi.json()).diaChi || []);
        }
        const lastOrder = resDon.ok ? (await resDon.json()).don?.[0] : null;
        if (lastOrder) {
          setFormValues({
            fullName: lastOrder.customer_name || "",
            phone: lastOrder.phone || "",
            note: "",
          });
        } else {
          setFormValues((prev) => ({ ...prev, phone: user.phone || "" }));
        }
      }
    };
    const fetchCoupons = async () => {
      const now = new Date().toISOString();
      const quaCuaToi: QuaDonDau | null = await fetch("/api/toi/qua-don-dau", {
        cache: "no-store",
      })
        .then((r) => r.json())
        .catch(() => null);
      setQua(quaCuaToi);
      const { data } = await supabase
        .from("coupons")
        .select("*")
        .eq("is_active", true)
        .or(`expiry_date.is.null,expiry_date.gt.${now}`)
        .order("min_order_value", { ascending: true })
        .limit(5);
      if (data)
        setAvailableCoupons(
          data.filter(
            (c) =>
              (c.usage_limit === 0 || c.used_count < c.usage_limit) &&
              // Mã đơn đầu chỉ dành cho khách đã đăng nhập và chưa từng đặt hàng
              (c.code !== MA_DON_DAU || quaCuaToi?.trangThai === "duoc-nhan"),
          ),
        );
    };
    fetchData();
    fetchCoupons();
  }, []);

  // --- TÍNH NGÀY GIAO HÀNG CHUẨN SHOPEE ---
  useEffect(() => {
    if (currentCityName) {
      const lowerCity = currentCityName.toLowerCase();
      const today = new Date();
      let minDays = 3,
        maxDays = 5;

      if (isHCMC) {
        minDays = 1;
        maxDays = 3;
      } else if (
        lowerCity.includes("long an") ||
        lowerCity.includes("tiền giang") ||
        lowerCity.includes("cần thơ") ||
        lowerCity.includes("bình dương") ||
        lowerCity.includes("đồng nai")
      ) {
        minDays = 2;
        maxDays = 3;
      } else if (lowerCity.includes("đà nẵng") || lowerCity.includes("huế")) {
        minDays = 3;
        maxDays = 4;
      } else if (
        lowerCity.includes("hà nội") ||
        lowerCity.includes("hải phòng")
      ) {
        minDays = 3;
        maxDays = 5;
      }
      const dateMin = new Date(today);
      dateMin.setDate(today.getDate() + minDays);
      const dateMax = new Date(today);
      dateMax.setDate(today.getDate() + maxDays);
      setShippingEstimate(
        `Nhận hàng từ: ${dateMin.getDate()}/${dateMin.getMonth() + 1} - ${dateMax.getDate()}/${dateMax.getMonth() + 1}`,
      );
    }
  }, [isHCMC, currentCityName]);

  const availableTimeSlots = useMemo(() => {
    if (!selectedDate.includes("Hôm nay")) return TIME_SLOTS;
    const currentHour = new Date().getHours();
    return TIME_SLOTS.filter((slot) => {
      const startHour = parseInt(slot.split(":")[0]);
      return startHour > currentHour;
    });
  }, [selectedDate]);

  const handleAddressBookChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedAddressId(id);
    if (id !== "new") {
      const addr = savedAddresses.find((a) => a.id.toString() === id);
      if (addr) {
        setFormValues((prev) => ({
          ...prev,
          fullName: addr.name || "",
          phone: addr.phone || "",
        }));
      }
    } else {
      setAddressData({ city: "", district: "", ward: "", specific: "" });
    }
  };

  const getFullAddress = () => {
    if (selectedAddressId !== "new") {
      const addr = savedAddresses.find(
        (a) => a.id.toString() === selectedAddressId,
      );
      return addr ? addr.full_address : "";
    }
    const city = addressData.city.split("|")[1] || "";
    const dist = addressData.district.split("|")[1] || "";
    const ward = addressData.ward.split("|")[1] || "";
    return `${addressData.specific}, ${ward}, ${dist}, ${city}`
      .replace(/^, /, "")
      .replace(/, ,/g, ",");
  };

  const filteredStores = pharmacyLocations.filter((store) => {
    if (!addressData.city) return true;
    const currentCityCode = addressData.city.split("|")[0];
    return store.city_code === currentCityCode;
  });

  const finalAmount = subTotal - discountAmount + shippingFee;

  const checkCoupon = async (codeOverride?: string) => {
    setCouponMessage({ type: "", text: "" });
    setCheckingCoupon(true);
    const codeToTest = (codeOverride || couponCode).toUpperCase().trim();
    if (codeOverride) setCouponCode(codeOverride);
    if (!codeToTest) {
      setCheckingCoupon(false);
      return;
    }
    if (codeToTest === MA_DON_DAU && qua?.trangThai !== "duoc-nhan") {
      setCouponMessage({
        type: "error",
        text:
          qua?.trangThai === "da-dat"
            ? "Mã này chỉ dành cho đơn đầu tiên trên web."
            : "Bạn đăng nhập bằng số điện thoại để nhận mã này.",
      });
      setCheckingCoupon(false);
      return;
    }
    try {
      const { data: coupon, error } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", codeToTest)
        .eq("is_active", true)
        .single();
      if (error || !coupon) {
        setAppliedCoupon(null);
        setDiscountAmount(0);
        setCouponMessage({ type: "error", text: "❌ Mã không tồn tại!" });
        return;
      }
      if (subTotal < coupon.min_order_value) {
        setAppliedCoupon(null);
        setDiscountAmount(0);
        setCouponMessage({
          type: "error",
          text: `❌ Đơn từ ${Number(coupon.min_order_value).toLocaleString("vi-VN")}đ mới được dùng!`,
        });
        return;
      }

      let discount = 0;
      if (coupon.discount_type === "percent") {
        discount = (subTotal * coupon.discount_value) / 100;
        if (
          coupon.max_discount_amount > 0 &&
          discount > coupon.max_discount_amount
        )
          discount = coupon.max_discount_amount;
      } else {
        discount = coupon.discount_value;
      }
      if (discount > subTotal) discount = subTotal;

      setDiscountAmount(discount);
      setAppliedCoupon(coupon);
      setCouponMessage({
        type: "success",
        text: `✅ Áp dụng thành công: -${discount.toLocaleString("vi-VN")}đ`,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setCheckingCoupon(false);
    }
  };

  // --- LOGIC TỰ ĐỘNG CHỌN MÃ GIẢM GIÁ TỐT NHẤT ---
  const bestCouponId = useMemo(() => {
    let bestId = null;
    let maxD = 0;
    availableCoupons.forEach((c) => {
      if (subTotal >= c.min_order_value) {
        let d =
          c.discount_type === "percent"
            ? (subTotal * c.discount_value) / 100
            : c.discount_value;
        if (c.max_discount_amount > 0 && d > c.max_discount_amount)
          d = c.max_discount_amount;
        if (d > subTotal) d = subTotal;
        if (d > maxD) {
          maxD = d;
          bestId = c.id;
        }
      }
    });
    return bestId;
  }, [availableCoupons, subTotal]);

  useEffect(() => {
    let best = null;
    let maxD = 0;
    availableCoupons.forEach((c) => {
      if (subTotal >= c.min_order_value) {
        let d =
          c.discount_type === "percent"
            ? (subTotal * c.discount_value) / 100
            : c.discount_value;
        if (c.max_discount_amount > 0 && d > c.max_discount_amount)
          d = c.max_discount_amount;
        if (d > subTotal) d = subTotal;
        if (d > maxD) {
          maxD = d;
          best = c;
        }
      }
    });

    let currentD = 0;
    let currentValid = false;
    if (appliedCoupon) {
      if (subTotal >= (appliedCoupon as any).min_order_value) {
        currentValid = true;
        currentD =
          (appliedCoupon as any).discount_type === "percent"
            ? (subTotal * (appliedCoupon as any).discount_value) / 100
            : (appliedCoupon as any).discount_value;
        if (
          (appliedCoupon as any).max_discount_amount > 0 &&
          currentD > (appliedCoupon as any).max_discount_amount
        )
          currentD = (appliedCoupon as any).max_discount_amount;
        if (currentD > subTotal) currentD = subTotal;
      }
    }

    // [SỬA LỖI BUILD]: Ép kiểu (as any) để tránh lỗi 'never'
    if (best && maxD > currentD) {
      if (
        (appliedCoupon as any)?.id !== (best as any).id ||
        discountAmount !== maxD
      ) {
        setAppliedCoupon(best);
        setCouponCode((best as any).code);
        setDiscountAmount(maxD);
        setCouponMessage({
          type: "success",
          text: `✅ Đã tự động áp dụng mã ưu đãi lớn nhất: -${maxD.toLocaleString("vi-VN")}đ`,
        });
      }
    } else if (currentValid) {
      if (discountAmount !== currentD) setDiscountAmount(currentD);
    } else {
      if (appliedCoupon !== null || discountAmount !== 0) {
        setAppliedCoupon(null);
        setDiscountAmount(0);
        if (couponMessage.text !== "⚠️ Mã đã bị hủy do chưa đủ điều kiện!") {
          setCouponMessage({
            type: "error",
            text: "⚠️ Mã đã bị hủy do chưa đủ điều kiện!",
          });
        }
      }
    }
  }, [
    subTotal,
    availableCoupons,
    appliedCoupon,
    discountAmount,
    couponMessage.text,
  ]);

  // Handle Order
  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    if (selectedItems.length === 0) {
      alert("Giỏ hàng trống!");
      setLoading(false);
      return;
    }

    const selectedStore = pharmacyLocations.find(
      (s) => s.id === selectedStoreId,
    );
    const finalAddress =
      deliveryMethod === "store"
        ? `[NHẬN TẠI KHO] ${selectedStore?.name} - ${selectedStore?.address}`
        : getFullAddress();

    if (
      deliveryMethod === "home" &&
      selectedAddressId === "new" &&
      (!addressData.city || !addressData.specific)
    ) {
      alert("Vui lòng điền địa chỉ!");
      setLoading(false);
      return;
    }

    if (user && deliveryMethod === "home" && selectedAddressId === "new") {
      try {
        await fetch("/api/toi/dia-chi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formValues.fullName,
            phone: formValues.phone,
            full_address: finalAddress,
          }),
        });
      } catch (err) {}
    }

    let deliveryNote = "";
    if (deliveryMethod === "home") {
      deliveryNote =
        shippingMode === "express"
          ? `Giao trong ngày: ${shippingEstimate || "Trong ngày"}`
          : `Giao tiêu chuẩn: ${shippingEstimate}`;
    }

    const freeShipText = shippingFee === 0 ? "Có" : "Không";
    const orderNote = [
      deliveryNote ? `${deliveryNote}` : null,
      formValues.note ? formValues.note : null,
      `Phương thức ship: ${shippingMode === "express" ? "Giao trong ngày" : "Giao tiêu chuẩn"}`,
      `Freeship: ${freeShipText}`,
      `Phí ship: ${shippingFee.toLocaleString("vi-VN")}đ`,
    ]
      .filter(Boolean)
      .join(" | ");

    const orderInfo = {
      name: formValues.fullName,
      phone: formValues.phone,
      address: finalAddress,
      note: orderNote,
      deliveryMethod: deliveryMethod,
    };

    const itemsToOrder = cart.filter((item) => selectedItems.includes(item.key));
    try {
      const response = await fetch("/api/payment/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: itemsToOrder,
          totalAmount: finalAmount,
          subTotal: subTotal,
          couponCode: appliedCoupon ? (appliedCoupon as any).code : null,
          customer: orderInfo,
          paymentMethod: paymentMethod,
          shippingFee,
          isFreeShip: shippingFee === 0,
          shippingMode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.boMa) {
          // Mã không dùng được: gỡ ra để khách xem lại tổng tiền rồi đặt tiếp
          const maHong = (appliedCoupon as any)?.code;
          setAvailableCoupons((ds) => ds.filter((c) => c.code !== maHong));
          setAppliedCoupon(null);
          setDiscountAmount(0);
          setCouponCode("");
          setCouponMessage({ type: "error", text: data.error });
        }
        throw new Error(data.error);
      }
      if (data.url) window.location.href = data.url;
      else {
        itemsToOrder.forEach((item) => removeFromCart(item.key));
        alert("✅ Đặt hàng thành công!");
        router.push("/");
      }
    } catch (error: any) {
      alert("❌ " + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-xl font-bold text-gray-900">Giỏ hàng đang trống</h1>
        <p className="text-sm text-gray-600">
          Chọn sản phẩm rồi quay lại đây để đặt hàng.
        </p>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Xem sản phẩm
        </button>
      </div>
    );

  return (
    <div className="min-h-screen bg-nen p-4 font-sans pt-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-blue-800 mb-8 border-l-4 border-blue-600 pl-4">
          Thanh toán
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold text-gray-700 mb-4">
                1. Giỏ hàng ({cart.length})
              </h2>
              {thongBaoGia.length > 0 && (
                <ul className="mb-4 space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  {thongBaoGia.map((dong) => (
                    <li key={dong}>{dong}</li>
                  ))}
                </ul>
              )}
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex gap-4 border-b pb-4 items-start mb-4"
                >
                  <div className="w-20 h-20 border rounded overflow-hidden flex-shrink-0 bg-white">
                    <img
                      src={item.img}
                      alt={item.title}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-800 text-sm md:text-base">
                      {item.title}
                    </h3>
                    <p className="text-blue-600 font-bold mb-2">
                      {item.price.toLocaleString("vi-VN")}đ
                      {item.unit && (
                        <span className="font-normal text-gray-500">
                          {" "}/ {item.unit}
                        </span>
                      )}
                    </p>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center border rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.key, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          className="w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600"
                        >
                          -
                        </button>
                        <span className="w-10 h-8 flex items-center justify-center text-sm font-bold bg-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.key, item.quantity + 1)
                          }
                          className="w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        className="text-xs text-red-500 hover:text-red-700 font-medium underline"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white p-6 rounded-lg shadow sticky top-4">
              <h2 className="text-xl font-bold text-gray-700 mb-4 border-b pb-2">
                2. Nhận hàng & Thanh toán
              </h2>

              <form onSubmit={handleOrder} className="space-y-4">
                <div className="flex gap-4 mb-4">
                  <label
                    className={`flex-1 p-3 border rounded-lg cursor-pointer flex items-center justify-center gap-2 ${deliveryMethod === "home" ? "border-blue-600 bg-blue-50 text-blue-700 font-bold" : "hover:bg-gray-50"}`}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === "home"}
                      onChange={() => setDeliveryMethod("home")}
                      className="hidden"
                    />
                    <span>🚚 Giao tận nơi</span>
                  </label>
                  <label
                    className={`flex-1 p-3 border rounded-lg cursor-pointer flex items-center justify-center gap-2 ${deliveryMethod === "store" ? "border-blue-600 bg-blue-50 text-blue-700 font-bold" : "hover:bg-gray-50"}`}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === "store"}
                      onChange={() => setDeliveryMethod("store")}
                      className="hidden"
                    />
                    <span>🏪 Nhận tại nhà thuốc</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <input
                    required
                    name="fullName"
                    type="text"
                    placeholder="Họ và tên"
                    className="checkout-field w-full border p-3 rounded-lg bg-gray-50"
                    value={formValues.fullName || ""}
                    onChange={(e) =>
                      setFormValues({ ...formValues, fullName: e.target.value })
                    }
                  />
                  <input
                    required
                    name="phone"
                    type="tel"
                    placeholder="Số điện thoại"
                    className="checkout-field w-full border p-3 rounded-lg bg-gray-50"
                    value={formValues.phone || ""}
                    onChange={(e) =>
                      setFormValues({ ...formValues, phone: e.target.value })
                    }
                  />
                </div>

                {deliveryMethod === "home" && (
                  <div className="space-y-4 animate-fade-in border-t pt-4 mt-4">
                    {savedAddresses.length > 0 && (
                      <div className="mb-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">
                          Sổ địa chỉ:
                        </label>
                        <select
                          value={selectedAddressId || ""}
                          onChange={handleAddressBookChange}
                          className="checkout-field w-full border p-2.5 rounded-lg text-sm bg-blue-50 border-blue-200"
                        >
                          {savedAddresses.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} - {a.full_address.substring(0, 30)}...
                            </option>
                          ))}
                          <option value="new">+ Thêm địa chỉ mới</option>
                        </select>
                      </div>
                    )}

                    {selectedAddressId === "new" && (
                      <div className="space-y-3 bg-gray-50 p-3 rounded border">
                        <p className="text-xs font-bold text-gray-700 uppercase">
                          Địa chỉ nhận hàng mới:
                        </p>
                        <select
                          className="checkout-field w-full p-2 border rounded"
                          value={addressData.city || ""}
                          onChange={(e) =>
                            setAddressData({
                              ...addressData,
                              city: e.target.value,
                              district: "",
                              ward: "",
                            })
                          }
                        >
                          <option value="">-- Chọn Tỉnh/Thành phố --</option>
                          {cities.map((c: any) => (
                            <option key={c.code} value={`${c.code}|${c.name}`}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          className="checkout-field w-full p-2 border rounded"
                          value={addressData.district || ""}
                          disabled={!addressData.city}
                          onChange={(e) =>
                            setAddressData({
                              ...addressData,
                              district: e.target.value,
                              ward: "",
                            })
                          }
                        >
                          <option value="">-- Chọn Quận/Huyện --</option>
                          {districts.map((d: any) => (
                            <option key={d.code} value={`${d.code}|${d.name}`}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                        <select
                          className="checkout-field w-full p-2 border rounded"
                          value={addressData.ward || ""}
                          disabled={!addressData.district}
                          onChange={(e) =>
                            setAddressData({
                              ...addressData,
                              ward: e.target.value,
                            })
                          }
                        >
                          <option value="">-- Chọn Phường/Xã --</option>
                          {wards.map((w: any) => (
                            <option key={w.code} value={`${w.code}|${w.name}`}>
                              {w.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Số nhà, tên đường cụ thể..."
                          className="checkout-field w-full p-2 border rounded"
                          value={addressData.specific || ""}
                          onChange={(e) =>
                            setAddressData({
                              ...addressData,
                              specific: e.target.value,
                            })
                          }
                        />
                      </div>
                    )}

                    <div className="space-y-3">
                      <div className="grid gap-2">
                        <label
                          className={`p-3 border rounded-lg cursor-pointer ${shippingMode === "standard" ? "border-blue-600 bg-blue-50" : "hover:bg-gray-50"}`}
                        >
                          <div className="flex items-start gap-2">
                            <input
                              type="radio"
                              name="shippingMode"
                              checked={shippingMode === "standard"}
                              onChange={() => setShippingMode("standard")}
                              className="mt-1"
                            />
                            <div>
                              <p className="text-sm font-bold text-blue-800">
                                Giao tiêu chuẩn
                              </p>
                              <p className="text-xs text-blue-700 font-medium">
                                Freeship từ 99k • Dự kiến{" "}
                                {shippingEstimate || "đang kiểm tra..."}
                              </p>
                            </div>
                          </div>
                        </label>

                        <label
                          className={`p-3 border rounded-lg ${hasExpressShippingEligibility ? "cursor-pointer" : "cursor-not-allowed opacity-70"} ${shippingMode === "express" ? "border-blue-600 bg-blue-50" : "hover:bg-gray-50"}`}
                        >
                          <div className="flex items-start gap-2">
                            <input
                              type="radio"
                              name="shippingMode"
                              checked={shippingMode === "express"}
                              onChange={() => setShippingMode("express")}
                              disabled={!hasExpressShippingEligibility}
                              className="mt-1"
                            />
                            <div>
                              <p className="text-sm font-bold text-blue-800">
                                Giao trong ngày
                              </p>
                              <p className="text-xs text-blue-700 font-medium">
                                {isScanningAddress
                                  ? "Đang quét địa chỉ..."
                                  : hasExpressShippingEligibility
                                    ? `Có thể giao ngay • Cơ sở gần nhất cách ${expressShippingDistance?.toFixed(1)}km`
                                    : subTotal < 300000
                                      ? "Đơn tối thiểu 300k để chọn giao nhanh"
                                      : "Cần địa chỉ trong vòng 10km từ cơ sở hiện tại"}
                              </p>
                            </div>
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {deliveryMethod === "store" && (
                  <div className="space-y-2 animate-fade-in border-t pt-4 mt-4">
                    <p className="text-sm font-bold text-gray-600">
                      {addressData.city
                        ? `Nhà thuốc tại ${addressData.city.split("|")[1]}:`
                        : "Danh sách nhà thuốc gần bạn:"}
                    </p>
                    {filteredStores.length > 0 ? (
                      filteredStores.map((store: any) => (
                        <label
                          key={store.id}
                          className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer ${selectedStoreId === store.id ? "border-blue-600 bg-blue-50" : "hover:bg-gray-50"}`}
                        >
                          <input
                            type="radio"
                            name="store"
                            checked={selectedStoreId === store.id}
                            onChange={() => setSelectedStoreId(store.id)}
                            className="mt-1"
                          />
                          <div>
                            <div className="font-bold text-sm text-blue-800">
                              {store.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {store.address}
                            </div>
                            <div className="text-xs text-green-600 font-bold mt-1">
                              ✓ Còn hàng
                            </div>
                          </div>
                        </label>
                      ))
                    ) : (
                      <div className="text-center py-4 bg-gray-50 rounded border border-dashed text-gray-500 text-sm">
                        😔 Chưa có nhà thuốc nào ở khu vực này.
                        <br />
                        Vui lòng chọn tỉnh thành khác hoặc chọn "Giao tận nơi".
                      </div>
                    )}
                  </div>
                )}

                <textarea
                  name="note"
                  rows={1}
                  placeholder="Ghi chú đơn hàng (nếu có)"
                  className="checkout-field w-full border p-3 rounded-lg bg-gray-50 mt-4"
                  value={formValues.note || ""}
                  onChange={(e) =>
                    setFormValues({ ...formValues, note: e.target.value })
                  }
                ></textarea>

                <div className="mt-6 border-t pt-4">
                  <h3 className="text-sm font-bold text-gray-700 mb-3 uppercase">
                    Phương thức thanh toán
                  </h3>
                  <div className="space-y-3">
                    <label
                      className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition border-blue-600 bg-blue-50`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value="COD"
                        checked={paymentMethod === "COD"}
                        readOnly
                        className="w-4 h-4 text-blue-600"
                      />
                      <div className="flex-1">
                        <p className="font-bold text-gray-800 text-sm">
                          Thanh toán khi nhận hàng (COD)
                        </p>
                        <p className="text-xs text-gray-500">
                          Nhận hàng, kiểm tra rồi mới thanh toán bằng tiền mặt
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-dashed border-blue-300">
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Nhập mã giảm giá..."
                      className="min-w-0 flex-1 p-2 border rounded font-bold uppercase outline-none focus:ring-2 focus:ring-blue-400"
                      value={couponCode || ""}
                      onChange={(e) => setCouponCode(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => checkCoupon()}
                      disabled={checkingCoupon}
                      className="shrink-0 whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white px-4 rounded font-bold transition"
                    >
                      {checkingCoupon ? "..." : "Áp dụng"}
                    </button>
                  </div>

                  {qua?.trangThai === "chua-dang-nhap" && (
                    <p className="mb-2 text-sm text-gray-800">
                      Đơn online đầu tiên từ {formatPrice(qua.toiThieu)}đ được
                      giảm {formatPrice(qua.giam)}đ.{" "}
                      <Link
                        href="/login?qua=1&redirect=/checkout"
                        className="font-bold text-action underline"
                      >
                        Đăng nhập để nhận
                      </Link>
                    </p>
                  )}

                  {couponMessage.text && (
                    <p
                      className={`text-xs font-bold ${couponMessage.type === "error" ? "text-red-600" : "text-green-600"}`}
                    >
                      {couponMessage.text}
                    </p>
                  )}

                  {availableCoupons.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-dashed border-blue-200">
                      <p className="text-xs font-bold text-gray-500 uppercase mb-3">
                        🎁 Mã ưu đãi dành cho bạn:
                      </p>
                      <div className="space-y-3">
                        {availableCoupons.map((c) => {
                          const isBest = c.id === bestCouponId;
                          const isApplied = (appliedCoupon as any)?.id === c.id;

                          return (
                            <div
                              key={c.id}
                              className={`flex flex-col p-3 rounded-lg border transition-all ${isApplied ? "border-blue-500 bg-blue-50 shadow-md" : "bg-white border-gray-200 shadow-sm hover:border-blue-300"}`}
                            >
                              <div className="flex justify-between items-start mb-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-blue-800 text-base">
                                    {c.code}
                                  </span>
                                  {isBest && (
                                    <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                                      🔥 Tốt nhất
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => checkCoupon(c.code)}
                                  className={`font-bold text-xs px-3 py-1.5 rounded transition-all ${isApplied ? "bg-gray-200 text-gray-500 cursor-not-allowed" : "bg-blue-100 text-blue-600 hover:bg-blue-200"}`}
                                  disabled={isApplied}
                                >
                                  {isApplied ? "Đang dùng" : "Dùng mã"}
                                </button>
                              </div>
                              <div className="text-gray-600 text-xs space-y-1 mt-1">
                                <p>
                                  <span className="font-semibold text-gray-800">
                                    Giảm{" "}
                                    {c.discount_type === "percent"
                                      ? `${c.discount_value}%`
                                      : `${c.discount_value.toLocaleString("vi-VN")}đ`}
                                  </span>
                                  {c.max_discount_amount > 0 && (
                                    <span>
                                      {" "}
                                      (Tối đa{" "}
                                      {c.max_discount_amount.toLocaleString(
                                        "vi-VN",
                                      )}
                                      đ)
                                    </span>
                                  )}
                                </p>
                                <p>
                                  Đơn tối thiểu:{" "}
                                  {c.min_order_value.toLocaleString("vi-VN")}đ
                                </p>
                              </div>

                              {subTotal < c.min_order_value && (
                                <div className="mt-2 pt-2 border-t border-gray-100">
                                  <p className="text-red-500 text-[11px] font-medium flex items-center gap-1">
                                    <span>❌</span> Mua thêm{" "}
                                    {(
                                      c.min_order_value - subTotal
                                    ).toLocaleString("vi-VN")}
                                    đ để dùng mã này
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Tạm tính:</span>
                    <span>{subTotal.toLocaleString("vi-VN")}đ</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Phí vận chuyển:</span>
                    {shippingFee === 0 ? (
                      <span className="text-green-600 font-bold">Miễn phí</span>
                    ) : (
                      <span>{shippingFee.toLocaleString("vi-VN")}đ</span>
                    )}
                  </div>
                  {deliveryMethod === "home" && shippingMode === "express" && (
                    <p className="text-xs text-green-600 italic text-right">
                      Giao trong ngày miễn phí khi đơn từ 300k và khoảng cách
                      ≤10km
                    </p>
                  )}
                  {deliveryMethod === "home" && subTotal < 99000 && (
                    <p className="text-xs text-orange-500 italic text-right">
                      Mua thêm {(99000 - subTotal).toLocaleString("vi-VN")}đ để
                      được Freeship tiêu chuẩn
                    </p>
                  )}

                  {discountAmount > 0 && (
                    <div className="flex justify-between text-green-600 font-bold">
                      <span>Giảm giá:</span>
                      <span>-{discountAmount.toLocaleString("vi-VN")}đ</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-dashed text-base">
                    <span className="font-bold">Tổng thanh toán:</span>
                    <span className="text-2xl font-bold text-red-600">
                      {finalAmount.toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full text-white font-bold py-4 rounded-lg mt-4 shadow-lg ${loading ? "bg-gray-400" : "bg-red-600 hover:bg-red-700 transition"}`}
                >
                  {loading ? "ĐANG XỬ LÝ..." : `THANH TOÁN NGAY`}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Sản phẩm gợi ý */}
        <SuggestedProductsCart />
      </div>
    </div>
  );
}
