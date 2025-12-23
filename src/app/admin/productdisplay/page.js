"use client";
import React, { useEffect, useMemo, useState } from "react";
import { ShoppingCart, Plus, Minus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../lib/api";

const RAZORPAY_SDK_URL = "https://checkout.razorpay.com/v1/checkout.js";

const resolveProductId = (product) => product?._id ?? product?.id ?? null;

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const computeExpectedTime = (deliveryType) => {
  const base = new Date();

  switch (deliveryType) {
    case "Instant": {
      const instant = new Date(base.getTime() + 4 * 60 * 60 * 1000);
      return instant.toISOString();
    }
    case "Express": {
      const express = new Date(base.getTime() + 24 * 60 * 60 * 1000);
      return express.toISOString();
    }
    default: {
      const standard = new Date(base.getTime() + 3 * 24 * 60 * 60 * 1000);
      return standard.toISOString();
    }
  }
};

export default function ProductCartApp() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCart, setShowCart] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profile, setProfile] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  const [deliveryType, setDeliveryType] = useState("Standard");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [customDeliveryFee, setCustomDeliveryFee] = useState("");
  const [couponDiscount, setCouponDiscount] = useState("0");
  const [taxRate, setTaxRate] = useState("0");

  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  const [eligibleCoupon, setEligibleCoupon] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const authenticated = Boolean(token);
    setIsAuthenticated(authenticated);

    if (!showCart || cart.length === 0 || !authenticated) {
      return;
    }

    fetchProfileAndAddresses();
    fetchEligibleCoupon();
  }, [showCart, cart.length]);

  useEffect(() => {
    const existingScript = document.querySelector(`script[src="${RAZORPAY_SDK_URL}"]`);
    if (existingScript) {
      setRazorpayLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SDK_URL;
    script.async = true;
    script.onload = () => setRazorpayLoaded(true);
    script.onerror = () => {
      setRazorpayLoaded(false);
      toast.error("Failed to load Razorpay SDK. Please refresh and try again.");
    };
    document.body.appendChild(script);
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:4000/products");
      const data = await response.json();

      if (data.ok) {
        setProducts(data.products);
      } else {
        setError("Failed to fetch products");
      }
    } catch (err) {
      setError("Error connecting to server: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchProfileAndAddresses = async () => {
    try {
      const [profileRes, addressRes] = await Promise.all([
        api.get("/user/profile"),
        api.get("/user/addresses"),
      ]);

      setProfile(profileRes?.data?.user ?? null);
      const fetchedAddresses = addressRes?.data?.addresses ?? [];
      setAddresses(fetchedAddresses);

      const defaultAddress = fetchedAddresses.find((addr) => addr.isDefault);
      setSelectedAddressId(defaultAddress?._id ?? fetchedAddresses[0]?._id ?? null);
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to load profile or addresses");
    }
  };

  const fetchEligibleCoupon = async () => {
    try {
      const { data } = await api.get("/coupons/eligible");
      setEligibleCoupon(data.eligibleCoupon);
    } catch (err) {
      console.error("Failed to fetch eligible coupon:", err);
    }
  };

  const applyCoupon = async (code) => {
    try {
      const { data } = await api.post("/coupons/apply", { code });
      setAppliedCoupon(data.coupon);
      setCouponDiscount(data.coupon.value.toString());
      toast.success(`Coupon ${code} applied! ₹${data.coupon.value} discount`);
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to apply coupon");
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscount("0");
    toast.success("Coupon removed");
  };

  const addToCart = (product) => {
    setCart((prevCart) => {
      const productId = resolveProductId(product);
      if (!productId) {
        toast.error("Product data is missing an identifier.");
        return prevCart;
      }

      const unitPrice = toNumber(
        product?.price?.mrp ?? product?.price?.selling_price ?? product?.unitPrice ?? 0
      );
      const finalPrice = toNumber(
        product?.price?.selling_price ?? product?.finalPrice ?? unitPrice
      );
      const discount = Math.max(0, unitPrice - finalPrice);

      const existingItem = prevCart.find((item) => resolveProductId(item) === productId);

      if (existingItem) {
        return prevCart.map((item) =>
          resolveProductId(item) === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...prevCart,
        {
          ...product,
          quantity: 1,
          unitPrice,
          finalPrice,
          discount,
          image: product?.images?.[0] ?? product?.image ?? "",
        },
      ];
    });
  };

  const updateQuantity = (id, delta) => {
    setCart((prevCart) =>
      prevCart
        .map((item) =>
          resolveProductId(item) === id
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((prevCart) => prevCart.filter((item) => resolveProductId(item) !== id));
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce(
      (total, item) => total + toNumber(item.finalPrice) * item.quantity,
      0
    );

    const resolvedDeliveryFee =
      customDeliveryFee !== ""
        ? toNumber(customDeliveryFee)
        : deliveryType === "Instant"
        ? 99
        : deliveryType === "Express"
        ? 79
        : subtotal >= 500
        ? 0
        : 49;

    const resolvedCouponDiscount = toNumber(couponDiscount);
    const taxableBase = Math.max(0, subtotal - resolvedCouponDiscount);
    const resolvedTax = taxableBase * (toNumber(taxRate) / 100);
    const grandTotal = subtotal + resolvedDeliveryFee + resolvedTax - resolvedCouponDiscount;

    return {
      subtotal,
      deliveryFee: resolvedDeliveryFee,
      couponDiscount: resolvedCouponDiscount,
      tax: resolvedTax,
      grandTotal,
    };
  }, [cart, deliveryType, customDeliveryFee, couponDiscount, taxRate]);

  const getTotalItems = () => cart.reduce((total, item) => total + item.quantity, 0);

  const resetCartState = () => {
    setCart([]);
    setShowCart(false);
    setProfile(null);
    setAddresses([]);
    setSelectedAddressId(null);
    setCouponDiscount("0");
    setTaxRate("0");
    setDeliveryInstructions("");
    setAppliedCoupon(null);
    setEligibleCoupon(null);
  };

  const buildOrderPayload = () => {
    const sanitizedItems = cart.map((item) => {
      const productId = resolveProductId(item);
      return {
        productId,
        name: item.name,
        quantity: item.quantity,
        unitPrice: toNumber(item.unitPrice),
        discount: toNumber(item.discount),
        finalPrice: toNumber(item.finalPrice),
        image: item.image ?? item.images?.[0] ?? "",
      };
    });

    const selectedAddress = addresses.find((addr) => addr._id === selectedAddressId) ?? null;
    const addressPayload = selectedAddress
      ? {
          ...selectedAddress,
          contactName: profile?.name ?? selectedAddress?.label ?? "",
          contactPhone: profile?.phone ?? "",
        }
      : null;

    const pricingPayload = {
      subtotal: Number(totals.subtotal.toFixed(2)),
      deliveryFee: Number(totals.deliveryFee.toFixed(2)),
      couponDiscount: Number(totals.couponDiscount.toFixed(2)),
      tax: Number(totals.tax.toFixed(2)),
      grandTotal: Number(totals.grandTotal.toFixed(2)),
    };

    const deliveryPayload = {
      type: deliveryType,
      expectedTime: computeExpectedTime(deliveryType),
      instructions: deliveryInstructions,
    };

    return {
      items: sanitizedItems,
      pricing: pricingPayload,
      delivery: deliveryPayload,
      address: addressPayload,
      addressId: selectedAddress ? selectedAddress._id : null,
      couponCode: appliedCoupon?.code ?? null,
    };
  };

  const handleCheckout = async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

    if (!token) {
      setIsAuthenticated(false);
      toast.error("Please sign in before checkout.");
      return;
    }

    if (cart.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    if (!selectedAddressId) {
      toast.error("Please select an address for delivery.");
      return;
    }

    const orderPayload = buildOrderPayload();

    try {
      setCheckingOut(true);
      const normalizedPaymentMethod =
        paymentMethod === "RAZORPAY" ? "online" : "cod";

      const payload = {
        ...orderPayload,
        payment: {
          method: normalizedPaymentMethod,
        },
      };

      const { data } = await api.post("/payments/create", payload);
      const createdOrder = data?.order;

      if (!createdOrder) {
        toast.error("Failed to create order. Please try again.");
        return;
      }

      if (normalizedPaymentMethod === "cod") {
        toast.success("Order placed successfully! Payment due on delivery.");
        resetCartState();
        return;
      }

      if (!razorpayLoaded || typeof window.Razorpay === "undefined") {
        toast.error("Razorpay SDK not ready. Please refresh and try again.");
        return;
      }

      const {
        razorpayOrder,
        razorpayKeyId,
        orderId: backendOrderId,
      } = createdOrder;

      if (!razorpayOrder || !razorpayKeyId) {
        toast.error("Unable to initiate Razorpay order. Please try again.");
        return;
      }

      const razorpayOptions = {
        key: razorpayKeyId,
        order_id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: "Product Store",
        description: `Order ${backendOrderId}`,
        image: "/logo.png",
        notes: {
          backendOrderId,
        },
        prefill: {
          name: profile?.name ?? "",
          email: profile?.email ?? "",
          contact: profile?.phone ?? "",
        },
        theme: {
          color: "#4f46e5",
        },
        handler: async (paymentResponse) => {
          try {
            await api.post("/payments/verify", {
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
            });

            toast.success("Payment successful! Your order is confirmed.");
            resetCartState();
          } catch (verifyErr) {
            toast.error(
              verifyErr.response?.data?.message ??
                "Failed to verify payment. Please contact support."
            );
          }
        },
        modal: {
          ondismiss: () => {
            toast.error("Payment cancelled. Your order remains pending.");
          },
        },
      };

      const razorpayInstance = new window.Razorpay(razorpayOptions);
      razorpayInstance.open();
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to place order");
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 text-lg">Loading products...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
          <div className="text-red-500 text-center">
            <p className="text-xl font-semibold mb-2">Error</p>
            <p className="text-gray-600">{error}</p>
            <button
              onClick={fetchProducts}
              className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-indigo-600">Product Store</h1>
          <button
            onClick={() => setShowCart(!showCart)}
            className="relative p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition-colors"
          >
            <ShoppingCart size={24} />
            {getTotalItems() > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
                {getTotalItems()}
              </span>
            )}
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {showCart && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-20" onClick={() => setShowCart(false)}>
            <div
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl overflow-y-auto"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="p-6 space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-gray-800">Your Cart</h2>
                  <button onClick={() => setShowCart(false)} className="text-gray-500 hover:text-gray-700">
                    ✕
                  </button>
                </div>

                {cart.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">Your cart is empty</p>
                ) : (
                  <>
                    {!isAuthenticated && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
                        Please sign in to place your order.
                      </div>
                    )}

                    <div className="space-y-4">
                      {cart.map((item) => {
                        const id = resolveProductId(item);
                        return (
                          <div key={id} className="bg-gray-50 rounded-lg p-4">
                            <div className="flex justify-between items-start mb-2">
                              <h3 className="font-semibold text-gray-800">{item.name}</h3>
                              <button
                                onClick={() => removeFromCart(id)}
                                className="text-red-500 hover:text-red-700"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">{item.description}</p>
                            <div className="flex justify-between items-center">
                              <div>
                                <div className="text-lg font-bold text-indigo-600">
                                  ₹{toNumber(item.finalPrice)}
                                </div>
                                {item.discount > 0 && (
                                  <div className="text-xs text-gray-500">
                                    Save ₹{(toNumber(item.discount) * item.quantity).toFixed(2)}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => updateQuantity(id, -1)}
                                  className="p-1 bg-gray-200 rounded hover:bg-gray-300"
                                >
                                  <Minus size={16} />
                                </button>
                                <span className="font-semibold w-8 text-center">{item.quantity}</span>
                                <button
                                  onClick={() => updateQuantity(id, 1)}
                                  className="p-1 bg-gray-200 rounded hover:bg-gray-300"
                                >
                                  <Plus size={16} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {profile && (
                      <div className="bg-white border rounded-lg p-4">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">Profile</h3>
                        <p className="text-sm text-gray-600 font-semibold">{profile.name}</p>
                        <p className="text-sm text-gray-600 break-all">{profile.email}</p>
                        <p className="text-sm text-gray-600">{profile.phone}</p>
                      </div>
                    )}

                    <div className="bg-white border rounded-lg p-4">
                      <h3 className="text-lg font-bold text-gray-800 mb-3">Deliver To</h3>
                      {addresses.length === 0 ? (
                        <p className="text-sm text-gray-500">
                          No saved address found. Please add one in your profile.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {addresses.map((addr) => (
                            <label
                              key={addr._id}
                              className={`block border rounded-lg p-3 cursor-pointer transition ${
                                addr._id === selectedAddressId
                                  ? "border-indigo-500 bg-indigo-50"
                                  : "border-gray-200 hover:border-indigo-200"
                              }`}
                            >
                              <input
                                type="radio"
                                name="address"
                                value={addr._id}
                                checked={addr._id === selectedAddressId}
                                onChange={() => setSelectedAddressId(addr._id)}
                                className="hidden"
                              />
                              <p className="font-semibold text-gray-800">{addr.label}</p>
                              <p className="text-sm text-gray-600">
                                {addr.houseNo}, {addr.street}, {addr.landmark}
                              </p>
                              <p className="text-sm text-gray-600">
                                {addr.city}, {addr.state} - {addr.pincode}
                              </p>
                              {addr.isDefault && (
                                <span className="inline-block mt-1 px-2 py-0.5 text-xs font-semibold text-white bg-indigo-600 rounded-full">
                                  Default
                                </span>
                              )}
                            </label>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white border rounded-lg p-4 space-y-4">
                      <h3 className="text-lg font-bold text-gray-800">Delivery Options</h3>
                      <select
                        value={deliveryType}
                        onChange={(event) => setDeliveryType(event.target.value)}
                        className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="Standard">Standard (3 days)</option>
                        <option value="Express">Express (24 hours)</option>
                        <option value="Instant">Instant (4 hours)</option>
                      </select>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">
                          Delivery Instructions
                        </label>
                        <textarea
                          value={deliveryInstructions}
                          onChange={(event) => setDeliveryInstructions(event.target.value)}
                          placeholder="Any special notes for the delivery agent"
                          rows={2}
                          className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">
                          Delivery Fee (leave blank to auto-calculate)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={customDeliveryFee}
                          onChange={(event) => setCustomDeliveryFee(event.target.value)}
                          className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                          placeholder="e.g. 50"
                        />
                      </div>
                    </div>

                    <div className="bg-white border rounded-lg p-4 space-y-3">
                      <h3 className="text-lg font-bold text-gray-800">Coupons</h3>
                      {appliedCoupon ? (
                        <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                          <div>
                            <p className="font-semibold text-green-800">{appliedCoupon.code}</p>
                            <p className="text-sm text-green-600">₹{appliedCoupon.value} discount applied</p>
                          </div>
                          <button
                            onClick={removeCoupon}
                            className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
                          >
                            Remove
                          </button>
                        </div>
                      ) : eligibleCoupon ? (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="font-semibold text-blue-800">🎉 {eligibleCoupon} Available!</p>
                          <p className="text-sm text-blue-600 mb-2">Get ₹20 off on your first order</p>
                          <button
                            onClick={() => applyCoupon(eligibleCoupon)}
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                          >
                            Apply Coupon
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">No coupons available</p>
                      )}
                    </div>

                    <div className="bg-white border rounded-lg p-4 space-y-3">
                      <h3 className="text-lg font-bold text-gray-800">Payment Details</h3>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">Payment Method</label>
                        <select
                          value={paymentMethod}
                          onChange={(event) => setPaymentMethod(event.target.value)}
                          className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="COD">Cash on Delivery</option>
                          <option value="RAZORPAY">Razorpay (Online)</option>
                        </select>
                      </div>
                      {paymentMethod === "RAZORPAY" && (
                        <p className="text-xs text-gray-500">
                          You’ll be redirected to Razorpay’s secure checkout to complete your payment.
                        </p>
                      )}
                    </div>

                    <div className="bg-white border rounded-lg p-4 space-y-3">
                      <h3 className="text-lg font-bold text-gray-800">Pricing Summary</h3>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-gray-500">Subtotal</p>
                          <p className="font-semibold text-gray-800">
                            ₹{totals.subtotal.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Coupon Discount</p>
                          <p className="font-semibold text-green-600">
                            -₹{totals.couponDiscount.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Delivery Fee</p>
                          <p className="font-semibold text-gray-800">
                            ₹{totals.deliveryFee.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Tax Amount</p>
                          <p className="font-semibold text-gray-800">
                            ₹{totals.tax.toFixed(2)}
                          </p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-gray-500">Grand Total</p>
                          <p className="font-semibold text-indigo-600 text-lg">
                            ₹{totals.grandTotal.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={handleCheckout}
                      disabled={!isAuthenticated || checkingOut || addresses.length === 0}
                      className="w-full py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {checkingOut
                        ? "Placing Order…"
                        : paymentMethod === "COD"
                        ? "Checkout (COD)"
                        : "Pay with Razorpay"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => {
            const productId = resolveProductId(product);
            return (
              <div
                key={productId}
                className="bg-white rounded-xl shadow-lg overflow-hidden transform transition-all hover:scale-105 hover:shadow-2xl"
              >
                <div className="h-48 bg-gradient-to-br from-indigo-200 to-purple-300 flex items-center justify-center">
                  {product?.images && product.images.length > 0 ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center">
                      <ShoppingCart size={48} className="text-white mx-auto mb-2" />
                      <p className="text-white text-sm">No Image</p>
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <h3 className="text-lg font-bold text-gray-800 mb-2 truncate">{product.name}</h3>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{product.description}</p>
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <span className="text-2xl font-bold text-indigo-600">
                        ₹
                        {product?.price?.selling_price ??
                          product?.finalPrice ??
                          product?.unitPrice ??
                          0}
                      </span>
                      {product?.price?.mrp &&
                        product.price.mrp !== product.price.selling_price && (
                          <span className="text-sm text-gray-400 line-through ml-2">
                            ₹{product.price.mrp}
                          </span>
                        )}
                    </div>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    className="w-full py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center space-x-2"
                  >
                    <ShoppingCart size={20} />
                    <span>Add to Cart</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
