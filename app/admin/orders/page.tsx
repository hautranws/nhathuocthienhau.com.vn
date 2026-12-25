"use client";
import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { TRANG_THAI_DON, trangThaiDon } from "@/lib/trang-thai-don";

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [loc, setLoc] = useState("all");
  const [orderItems, setOrderItems] = useState<any[]>([]);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (data) setOrders(data);
      setLoading(false);
    };

    fetchOrders();
  }, []);

  const fetchOrderItems = async (orderId: number) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null); // Đóng lại nếu đang mở
      return;
    }
    setExpandedOrderId(orderId);
    
    // Lấy chi tiết món hàng
    const { data } = await supabase
      .from("order_items")
      .select("*")
      .eq("order_id", orderId);
    if (data) setOrderItems(data);
  };

  const updateStatus = async (id: number, status: string) => {
    const { data, error } = await supabase
      .from("orders")
      .update({ payment_status: status })
      .eq("id", id)
      .select("id");
    if (error || !data?.length) {
      alert("Chưa đổi được trạng thái đơn, bạn thử lại nhé.");
      return;
    }
    setOrders(orders.map(o => o.id === id ? {...o, payment_status: status} : o));
  };

  const parseOrderMeta = (orderNote: string = "") => {
    const parts = orderNote
      .split("|")
      .map((part) => part.trim())
      .filter(Boolean);

    const mapLocation = parts.find((part) => part.startsWith("Bản đồ:"))?.replace("Bản đồ:", "").trim() || "";
    const freeShip = parts.find((part) => part.startsWith("Freeship:"))?.replace("Freeship:", "").trim() || "";
    const shippingFee = parts.find((part) => part.startsWith("Phí ship:"))?.replace("Phí ship:", "").trim() || "";

    return { parts, mapLocation, freeShip, shippingFee };
  };

  return (
    <div className="bg-gray-50 p-6 font-sans">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Đơn hàng</h1>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {[{ id: "all", ten: "Tất cả" }, ...TRANG_THAI_DON].map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={loc === t.id}
              onClick={() => setLoc(t.id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                loc === t.id
                  ? "bg-green-600 text-white"
                  : "border border-gray-300 bg-white hover:bg-gray-50"
              }`}
            >
              {t.ten} (
              {
                orders.filter(
                  (o) =>
                    t.id === "all" || trangThaiDon(o.payment_status).id === t.id,
                ).length
              }
              )
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {orders.filter((o) => loc === "all" || trangThaiDon(o.payment_status).id === loc).map((order) => (
            <div key={order.id} className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
              {/* Header đơn hàng */}
              <div 
                className="p-4 flex flex-col md:flex-row justify-between items-center cursor-pointer hover:bg-gray-50 transition"
                onClick={() => fetchOrderItems(order.id)}
              >
                <div className="flex items-center gap-4">
                  <div className="bg-blue-100 text-blue-800 font-bold p-3 rounded-full h-12 w-12 flex items-center justify-center">
                    #{order.id}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800">{order.customer_name}</h3>
                    <p className="text-sm text-gray-500">{order.phone} - {new Date(order.created_at).toLocaleString('vi-VN')}</p>
                  </div>
                </div>

                <div className="flex items-center gap-6 mt-4 md:mt-0">
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Tổng tiền</p>
                    <p className="text-red-600 font-bold text-lg">
                      {Number(order.final_price ?? order.total_price).toLocaleString("vi-VN")}đ
                    </p>
                  </div>
                  
                  <div>
                    <select
                      onClick={(e) => e.stopPropagation()}
                      value={trangThaiDon(order.payment_status).id}
                      onChange={(e) => updateStatus(order.id, e.target.value)}
                      aria-label={`Trạng thái đơn #${order.id}`}
                      className={`h-11 rounded-lg px-3 text-sm font-bold ${trangThaiDon(order.payment_status).mau}`}
                    >
                      {TRANG_THAI_DON.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.ten}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Chi tiết đơn hàng (Mở rộng) */}
              {expandedOrderId === order.id && (
                <div className="bg-gray-50 p-4 border-t border-gray-100">
                  <h4 className="font-bold text-gray-700 mb-2 text-sm uppercase">Chi tiết sản phẩm:</h4>
                  <table className="w-full text-sm">
                    <thead>
                        <tr className="text-gray-500 border-b">
                            <th className="text-left pb-2">Tên món</th>
                            <th className="text-center pb-2">SL</th>
                            <th className="text-right pb-2">Đơn giá</th>
                        </tr>
                    </thead>
                    <tbody>
                        {orderItems.map((item, idx) => (
                            <tr key={idx} className="border-b border-gray-200 last:border-0">
                                <td className="py-2 text-gray-800">{item.product_name}</td>
                                <td className="py-2 text-center font-bold">x{item.quantity}</td>
                                <td className="py-2 text-right">{Number(item.price).toLocaleString('vi-VN')}đ</td>
                            </tr>
                        ))}
                    </tbody>
                  </table>
                  <div className="mt-4 pt-4 border-t border-gray-200 space-y-2">
                     <p className="text-sm"><strong>Địa chỉ giao:</strong> {order.address}</p>
                     {(() => {
                        const meta = parseOrderMeta(order.note || "");
                        return (
                          <>
                            {meta.mapLocation && (
                              <p className="text-sm">
                                <strong>Vị trí bản đồ:</strong> {meta.mapLocation}
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(meta.mapLocation)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="ml-2 text-blue-600 hover:underline"
                                >
                                  Mở Google Maps
                                </a>
                              </p>
                            )}
                            <p className="text-sm"><strong>Freeship:</strong> {meta.freeShip ? meta.freeShip : "Không rõ"}</p>
                            <p className="text-sm"><strong>Phí ship:</strong> {meta.shippingFee ? meta.shippingFee : "Đang tính"}</p>
                            {meta.parts.filter((part) => !part.startsWith("Freeship:") && !part.startsWith("Phí ship:") && !part.startsWith("Bản đồ:")) .length > 0 && (
                              <p className="text-sm"><strong>Ghi chú:</strong> {meta.parts.filter((part) => !part.startsWith("Freeship:") && !part.startsWith("Phí ship:") && !part.startsWith("Bản đồ:")) .join(" | ")}</p>
                            )}
                            <p className="text-sm"><strong>Thanh toán qua:</strong> {order.payment_method}</p>
                          </>
                        );
                     })()}
                  </div>
                </div>
              )}
            </div>
          ))}

          {orders.length === 0 && (
             <div className="text-center py-10 text-gray-500">Chưa có đơn hàng nào.</div>
          )}
        </div>
      </div>
    </div>
  );
}