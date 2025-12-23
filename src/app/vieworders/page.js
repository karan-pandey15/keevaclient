// "use client";
// import React, { useEffect, useState } from "react";
// import io from "socket.io-client";
// import {
//   Package,
//   MapPin,
//   CreditCard,
//   Truck,
//   Loader2,
//   RefreshCcw,
//   Wifi,
// } from "lucide-react";

// export default function OrdersList() {
//   const [orders, setOrders] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [socketConnected, setSocketConnected] = useState(false);
//   const [socket, setSocket] = useState(null);

//   const API_URL = "http://localhost:4000";

//   // ✅ Fetch orders with socketId to join the correct room
//   const fetchOrders = async (socketId = null) => {
//     setLoading(true);
//     setError(null);

//     try {
//       const token = localStorage.getItem("token");
//       if (!token) {
//         setError("No token found in localStorage!");
//         setLoading(false);
//         return;
//       }

//       const url = socketId
//         ? `${API_URL}/orders?socketId=${socketId}`
//         : `${API_URL}/orders`;

//       const res = await fetch(url, {
//         method: "GET",
//         headers: {
//           "Content-Type": "application/json",
//           Authorization: `Bearer ${token}`,
//         },
//       });

//       const data = await res.json();

//       if (res.ok && data.ok) {
//         setOrders(data.orders);
//       } else {
//         setError(data.message || "Failed to fetch orders");
//       }
//     } catch (err) {
//       console.error("Fetch error:", err);
//       setError("Network error");
//     } finally {
//       setLoading(false);
//     }
//   };

//   // ✅ Setup socket.io
//   useEffect(() => {
//     const token = localStorage.getItem("token");
//     if (!token) {
//       setError("No token found in localStorage!");
//       return;
//     }

//     const s = io(API_URL, {
//       auth: { token },
//       transports: ["websocket"],
//     });

//     setSocket(s);

//     s.on("connect", () => {
//       console.log("✅ Connected to socket.io", s.id);
//       setSocketConnected(true);

//       // 🟢 Fetch orders now, passing socketId to join correct room
//       fetchOrders(s.id);
//     });

//     s.on("disconnect", () => {
//       console.log("❌ Disconnected from socket.io");
//       setSocketConnected(false);
//     });

//     // ✅ Listen for new order
//     s.on("orders:new", (newOrder) => {
//       console.log("📦 New Order Received:", newOrder);
//       setOrders((prev) => {
//         const exists = prev.some((o) => o._id === newOrder._id);
//         return exists ? prev : [newOrder, ...prev];
//       });
//     });

//     // ✅ Listen for order status update
//     s.on("orders:status", (update) => {
//       console.log("🔄 Order Updated:", update);
//       setOrders((prev) =>
//         prev.map((order) =>
//           order.orderId === update.orderId
//             ? { ...order, status: update.status }
//             : order
//         )
//       );
//     });

//     // ✅ Optional: handle orders:init
//     s.on("orders:init", (orders) => {
//       console.log("📋 Initial orders received:", orders);
//       setOrders(orders);
//     });

//     return () => {
//       s.disconnect();
//     };
//   }, []);

//   // Manual refresh button
//   const handleManualRefresh = () => {
//     if (socket?.id) {
//       fetchOrders(socket.id);
//     } else {
//       fetchOrders();
//     }
//   };

//   return (
//     <div className="min-h-screen bg-gray-100 p-6">
//       {/* Header */}
//       <div className="flex justify-between items-center mb-6">
//         <h1 className="text-2xl font-bold text-gray-800">🧾 My Orders</h1>
//         <div className="flex items-center gap-3">
//           <div
//             className={`flex items-center gap-1 text-sm ${
//               socketConnected ? "text-green-600" : "text-red-500"
//             }`}
//           >
//             <Wifi className="w-4 h-4" />
//             {socketConnected ? "Live" : "Offline"}
//           </div>
//           <button
//             onClick={handleManualRefresh}
//             className="flex items-center gap-2 bg-blue-600 text-white px-3 py-2 rounded-md text-sm hover:bg-blue-700 transition-all"
//           >
//             <RefreshCcw className="w-4 h-4" /> Refresh
//           </button>
//         </div>
//       </div>

//       {/* Loading */}
//       {loading && (
//         <div className="flex justify-center items-center h-64">
//           <Loader2 className="w-10 h-10 animate-spin text-gray-600" />
//         </div>
//       )}

//       {/* Error */}
//       {!loading && error && (
//         <div className="text-center text-red-600 font-medium">{error}</div>
//       )}

//       {/* Orders */}
//       {!loading && !error && (
//         <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
//           {orders.length === 0 ? (
//             <p className="text-gray-600 text-center col-span-full">
//               No orders found.
//             </p>
//           ) : (
//             orders.map((order) => (
//               <div
//                 key={order._id}
//                 className="bg-white rounded-xl shadow-md p-5 border border-gray-200 hover:shadow-lg transition-all"
//               >
//                 {/* Header */}
//                 <div className="flex justify-between items-center mb-3">
//                   <h2 className="font-semibold text-gray-800 text-sm">
//                     Order ID: {order.orderId}
//                   </h2>
//                   <span
//                     className={`text-xs px-2 py-1 rounded-full font-medium ${
//                       order.status === "Pending"
//                         ? "bg-yellow-100 text-yellow-700"
//                         : order.status === "Delivered"
//                         ? "bg-green-100 text-green-700"
//                         : "bg-gray-100 text-gray-700"
//                     }`}
//                   >
//                     {order.status}
//                   </span>
//                 </div>

//                 {/* Items */}
//                 <div className="mb-3">
//                   <div className="flex items-center gap-2 mb-1 text-gray-700">
//                     <Package className="w-4 h-4" />
//                     <span className="font-medium text-sm">Items</span>
//                   </div>
//                   <ul className="text-sm pl-6 space-y-1 text-gray-600">
//                     {order.items.map((item, i) => (
//                       <li key={i} className="flex justify-between">
//                         <span>{item.name}</span>
//                         <span>₹{item.finalPrice}</span>
//                       </li>
//                     ))}
//                   </ul>
//                 </div>

//                 {/* Pricing */}
//                 <div className="border-t pt-2 text-sm text-gray-700 mb-3">
//                   <div className="flex justify-between">
//                     <span>Subtotal:</span>
//                     <span>₹{order.pricing.subtotal}</span>
//                   </div>
//                   <div className="flex justify-between">
//                     <span>Delivery Fee:</span>
//                     <span>₹{order.pricing.deliveryFee}</span>
//                   </div>
//                   <div className="flex justify-between font-semibold text-gray-900">
//                     <span>Total:</span>
//                     <span>₹{order.pricing.grandTotal}</span>
//                   </div>
//                 </div>

//                 {/* Address */}
//                 <div className="border-t pt-2 mb-3">
//                   <div className="flex items-center gap-2 text-gray-700">
//                     <MapPin className="w-4 h-4" />
//                     <span className="font-medium text-sm">Address</span>
//                   </div>
//                   <p className="text-sm text-gray-600 pl-6">
//                     {order.address.label} — {order.address.houseNo},{" "}
//                     {order.address.street}, {order.address.city},{" "}
//                     {order.address.state} ({order.address.pincode})
//                   </p>
//                 </div>

//                 {/* Payment */}
//                 <div className="border-t pt-2 mb-3">
//                   <div className="flex items-center gap-2 text-gray-700">
//                     <CreditCard className="w-4 h-4" />
//                     <span className="font-medium text-sm">Payment</span>
//                   </div>
//                   <p className="text-sm text-gray-600 pl-6">
//                     Method: {order.payment.method}
//                   </p>
//                   <p className="text-sm text-gray-600 pl-6">
//                     Status: {order.payment.status}
//                   </p>
//                 </div>

//                 {/* Delivery */}
//                 <div className="border-t pt-2">
//                   <div className="flex items-center gap-2 text-gray-700">
//                     <Truck className="w-4 h-4" />
//                     <span className="font-medium text-sm">Delivery</span>
//                   </div>
//                   <p className="text-sm text-gray-600 pl-6">
//                     Type: {order.delivery.type}
//                   </p>
//                   <p className="text-sm text-gray-600 pl-6">
//                     ETA:{" "}
//                     {new Date(order.delivery.expectedTime).toLocaleString()}
//                   </p>
//                 </div>
//               </div>
//             ))
//           )}
//         </div>
//       )}
//     </div>
//   );
// }
"use client";
import React, { useEffect, useState } from "react";
import io from "socket.io-client";
import {
  Package,
  MapPin,
  CreditCard,
  Truck,
  Loader2,
  RefreshCcw,
  Wifi,
  Star,
  Send,
} from "lucide-react";

export default function OrdersList() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [socket, setSocket] = useState(null);
  const [ratingStatuses, setRatingStatuses] = useState({}); // { orderId: { can_rate, has_rated, ratings } }
  const [ratingForms, setRatingForms] = useState({}); // { orderId: { order_rating: { rating, review_text }, rider_rating: { rating, review_text } } }
  const [submittingRatings, setSubmittingRatings] = useState(new Set()); // Set of orderIds being submitted

  const API_URL = "http://localhost:4000";

  // ✅ Fetch orders with socketId to join the correct room
  const fetchOrders = async (socketId = null) => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("No token found in localStorage!");
        setLoading(false);
        return;
      }

      const url = socketId
        ? `${API_URL}/orders?socketId=${socketId}`
        : `${API_URL}/orders`;

      const res = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.ok && data.ok) {
        setOrders(data.orders);
        // Fetch rating statuses for delivered orders
        const deliveredOrders = data.orders.filter(order => order.status === "Delivered");
        deliveredOrders.forEach(order => fetchRatingStatus(order.orderId));
      } else {
        setError(data.message || "Failed to fetch orders");
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Fetch rating status for an order
  const fetchRatingStatus = async (orderId) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/orders/${orderId}/rating-status`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        setRatingStatuses(prev => ({
          ...prev,
          [orderId]: {
            can_rate: data.can_rate,
            has_rated: data.has_rated,
            ratings: data.ratings
          }
        }));
      }
    } catch (err) {
      console.error("Fetch rating status error:", err);
    }
  };

  // ✅ Submit ratings for an order
  const submitRatings = async (orderId) => {
    const form = ratingForms[orderId];
    if (!form || !form.order_rating || !form.rider_rating) return;

    setSubmittingRatings(prev => new Set(prev).add(orderId));

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/orders/${orderId}/rate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          order_rating: form.order_rating,
          rider_rating: form.rider_rating
        }),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        // Update rating status
        setRatingStatuses(prev => ({
          ...prev,
          [orderId]: {
            can_rate: false,
            has_rated: true,
            ratings: {
              order_rating: data.order_rating,
              rider_rating: data.rider_rating
            }
          }
        }));
        // Clear form
        setRatingForms(prev => {
          const newForms = { ...prev };
          delete newForms[orderId];
          return newForms;
        });
      } else {
        alert(data.message || "Failed to submit ratings");
      }
    } catch (err) {
      console.error("Submit ratings error:", err);
      alert("Network error while submitting ratings");
    } finally {
      setSubmittingRatings(prev => {
        const newSet = new Set(prev);
        newSet.delete(orderId);
        return newSet;
      });
    }
  };

  // ✅ Handle rating form changes
  const updateRatingForm = (orderId, type, field, value) => {
    setRatingForms(prev => ({
      ...prev,
      [orderId]: {
        ...prev[orderId],
        [type]: {
          ...prev[orderId]?.[type],
          [field]: value
        }
      }
    }));
  };

  // ✅ Setup socket.io
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("No token found in localStorage!");
      return;
    }

    const s = io(API_URL, {
      auth: { token },
      transports: ["websocket"],
    });

    setSocket(s);

    s.on("connect", () => {
      console.log("✅ Connected to socket.io", s.id);
      setSocketConnected(true);

      // 🟢 Fetch orders now, passing socketId to join correct room
      fetchOrders(s.id);
    });

    s.on("disconnect", () => {
      console.log("❌ Disconnected from socket.io");
      setSocketConnected(false);
    });

    // ✅ Listen for new order
    s.on("orders:new", (newOrder) => {
      console.log("📦 New Order Received:", newOrder);
      setOrders((prev) => {
        const exists = prev.some((o) => o._id === newOrder._id);
        return exists ? prev : [newOrder, ...prev];
      });
      // If new order is delivered, fetch its rating status
      if (newOrder.status === "Delivered") {
        fetchRatingStatus(newOrder.orderId);
      }
    });

    // ✅ Listen for order status update (including payment status)
    s.on("orders:status", (update) => {
      console.log("🔄 Order Updated:", update);
      setOrders((prev) =>
        prev.map((order) =>
          order.orderId === update.orderId
            ? {
                ...order,
                status: update.status,
                payment: {
                  ...order.payment,
                  status: update.paymentStatus,
                  transactionId: update.transactionId
                }
              }
            : order
        )
      );
      // If status changed to Delivered, fetch rating status
      if (update.status === "Delivered") {
        fetchRatingStatus(update.orderId);
      }
    });

    // ✅ Optional: handle orders:init
    s.on("orders:init", (orders) => {
      console.log("📋 Initial orders received:", orders);
      setOrders(orders);
      // Fetch rating statuses for delivered orders
      const deliveredOrders = orders.filter(order => order.status === "Delivered");
      deliveredOrders.forEach(order => fetchRatingStatus(order.orderId));
    });

    return () => {
      s.disconnect();
    };
  }, []);

  // Manual refresh button
  const handleManualRefresh = () => {
    if (socket?.id) {
      fetchOrders(socket.id);
    } else {
      fetchOrders();
    }
  };

  // Render star rating display
  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < rating ? "text-yellow-400 fill-current" : "text-gray-300"}`}
      />
    ));
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">🧾 My Orders</h1>
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1 text-sm ${
              socketConnected ? "text-green-600" : "text-red-500"
            }`}
          >
            <Wifi className="w-4 h-4" />
            {socketConnected ? "Live" : "Offline"}
          </div>
          <button
            onClick={handleManualRefresh}
            className="flex items-center gap-2 bg-blue-600 text-white px-3 py-2 rounded-md text-sm hover:bg-blue-700 transition-all"
          >
            <RefreshCcw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-10 h-10 animate-spin text-gray-600" />
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="text-center text-red-600 font-medium">{error}</div>
      )}

      {/* Orders */}
      {!loading && !error && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {orders.length === 0 ? (
            <p className="text-gray-600 text-center col-span-full">
              No orders found.
            </p>
          ) : (
            orders.map((order) => {
              const ratingStatus = ratingStatuses[order.orderId];
              const isSubmitting = submittingRatings.has(order.orderId);

              return (
                <div
                  key={order._id}
                  className="bg-white rounded-xl shadow-md p-5 border border-gray-200 hover:shadow-lg transition-all"
                >
                  {/* Header */}
                  <div className="flex justify-between items-center mb-3">
                    <h2 className="font-semibold text-gray-800 text-sm">
                      Order ID: {order.orderId}
                    </h2>
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${
                        order.status === "Pending"
                          ? "bg-yellow-100 text-yellow-700"
                          : order.status === "Delivered"
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  {/* Items */}
                  <div className="mb-3">
                    <div className="flex items-center gap-2 mb-1 text-gray-700">
                      <Package className="w-4 h-4" />
                      <span className="font-medium text-sm">Items</span>
                    </div>
                    <ul className="text-sm pl-6 space-y-1 text-gray-600">
                      {order.items.map((item, i) => (
                        <li key={i} className="flex justify-between">
                          <span>{item.name}</span>
                          <span>₹{item.finalPrice}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Pricing */}
                  <div className="border-t pt-2 text-sm text-gray-700 mb-3">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>₹{order.pricing.subtotal}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery Fee:</span>
                      <span>₹{order.pricing.deliveryFee}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-gray-900">
                      <span>Total:</span>
                      <span>₹{order.pricing.grandTotal}</span>
                    </div>
                  </div>

                  {/* Address */}
                  <div className="border-t pt-2 mb-3">
                    <div className="flex items-center gap-2 text-gray-700">
                      <MapPin className="w-4 h-4" />
                      <span className="font-medium text-sm">Address</span>
                    </div>
                    <p className="text-sm text-gray-600 pl-6">
                      {order.address.label} — {order.address.houseNo},{" "}
                      {order.address.street}, {order.address.city},{" "}
                      {order.address.state} ({order.address.pincode})
                    </p>
                  </div>

                  {/* Payment */}
                  <div className="border-t pt-2 mb-3">
                    <div className="flex items-center gap-2 text-gray-700">
                      <CreditCard className="w-4 h-4" />
                      <span className="font-medium text-sm">Payment</span>
                    </div>
                    <p className="text-sm text-gray-600 pl-6">
                      Method: {order.payment.method}
                    </p>
                    <p className="text-sm text-gray-600 pl-6">
                      Status: {order.payment.status}
                    </p>
                    {order.payment.transactionId && (
                      <p className="text-sm text-gray-600 pl-6">
                        Transaction ID: {order.payment.transactionId}
                      </p>
                    )}
                  </div>

                  {/* Delivery */}
                  <div className="border-t pt-2 mb-3">
                    <div className="flex items-center gap-2 text-gray-700">
                      <Truck className="w-4 h-4" />
                      <span className="font-medium text-sm">Delivery</span>
                    </div>
                    <p className="text-sm text-gray-600 pl-6">
                      Type: {order.delivery.type}
                    </p>
                    <p className="text-sm text-gray-600 pl-6">
                      ETA:{" "}
                      {new Date(order.delivery.expectedTime).toLocaleString()}
                    </p>
                  </div>

                  {/* Rating Section - Only for Delivered orders */}
                  {order.status === "Delivered" && (
                    <div className="border-t pt-3">
                      <h3 className="font-medium text-gray-800 text-sm mb-2">⭐ Ratings</h3>
                      
                      {ratingStatus?.has_rated ? ( 
                        <div>
                          <p className="text-sm font-medium text-gray-700">Order Rating:</p>
                          <div className="flex items-center gap-1">
                            {renderStars(ratingStatus?.ratings?.order_rating?.rating)}
                            <span className="text-sm text-gray-600 ml-2">
                              {ratingStatus?.ratings?.order_rating?.rating}/5
                            </span>
                          </div>
                          {ratingStatus?.ratings?.order_rating?.review_text && (
                            <p className="text-sm text-gray-600 mt-1 italic">
                              "{ratingStatus?.ratings?.order_rating?.review_text}"
                            </p>
                          )}
                        </div>
                      ) : ratingStatus?.can_rate ? (
                        // Show rating form
                        <div className="space-y-3">
                          {/* Order Rating */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Rate the Order:
                            </label>
                            <select
                              value={ratingForms[order.orderId]?.order_rating?.rating || ""}
                              onChange={(e) => updateRatingForm(order.orderId, "order_rating", "rating", parseInt(e.target.value))}
                              className="w-full p-2 border border-gray-300 rounded-md text-sm"
                            >
                              <option value="">Select rating</option>
                              {[1,2,3,4,5].map(num => (
                                <option key={num} value={num}>{num} Star{num > 1 ? 's' : ''}</option>
                              ))}
                            </select>
                            <textarea
                              placeholder="Optional review..."
                              value={ratingForms[order.orderId]?.order_rating?.review_text || ""}
                              onChange={(e) => updateRatingForm(order.orderId, "order_rating", "review_text", e.target.value)}
                              className="w-full mt-1 p-2 border border-gray-300 rounded-md text-sm"
                              rows="2"
                            />
                          </div>

                          {/* Rider Rating */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Rate the Rider:
                            </label>
                            <select
                              value={ratingForms[order.orderId]?.rider_rating?.rating || ""}
                              onChange={(e) => updateRatingForm(order.orderId, "rider_rating", "rating", parseInt(e.target.value))}
                              className="w-full p-2 border border-gray-300 rounded-md text-sm"
                            >
                              <option value="">Select rating</option>
                              {[1,2,3,4,5].map(num => (
                                <option key={num} value={num}>{num} Star{num > 1 ? 's' : ''}</option>
                              ))}
                            </select>
                            <textarea
                              placeholder="Optional review..."
                              value={ratingForms[order.orderId]?.rider_rating?.review_text || ""}
                              onChange={(e) => updateRatingForm(order.orderId, "rider_rating", "review_text", e.target.value)}
                              className="w-full mt-1 p-2 border border-gray-300 rounded-md text-sm"
                              rows="2"
                            />
                          </div>

                          {/* Submit Button */}
                          <button
                            onClick={() => submitRatings(order.orderId)}
                            disabled={isSubmitting || !ratingForms[order.orderId]?.order_rating?.rating || !ratingForms[order.orderId]?.rider_rating?.rating}
                            className="w-full flex items-center justify-center gap-2 bg-green-600 text-white px-3 py-2 rounded-md text-sm hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all"
                          >
                            {isSubmitting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Send className="w-4 h-4" />
                            )}
                            {isSubmitting ? "Submitting..." : "Submit Ratings"}
                          </button>
                        </div>
                      ) : (
                        // Loading or not available
                        <p className="text-sm text-gray-500">Checking rating status...</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
