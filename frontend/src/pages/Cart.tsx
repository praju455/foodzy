import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useCartStore } from '../store/cartStore';
import { useAuth } from '@clerk/clerk-react';
import { api } from '../api/axiosInstance';
import { getAddresses } from '../api/address.api';
import { applyCoupon, getBestCoupon } from '../api/coupon.api';
import {
  Trash2, CreditCard, Banknote, Wallet, Smartphone,
  MapPin, Navigation, CheckCircle, Loader2, ChevronRight,
  Shield, X, Edit2, Clock, ShoppingBag, Home, Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// UPI Apps
const UPI_APPS = [
  { name: 'PhonePe', emoji: '🟣', scheme: 'phonepe://pay' },
  { name: 'Google Pay', emoji: '🔵', scheme: 'tez://upi/pay' },
  { name: 'Paytm', emoji: '🔷', scheme: 'paytmmp://pay' },
  { name: 'BHIM UPI', emoji: '🟠', scheme: 'upi://pay' },
];

type Modal = 'none' | 'address' | 'payment' | 'upi' | 'success';

export default function Cart() {
  const cartItems = useCartStore(state => state.items);
  const restaurant_id = useCartStore(state => state.restaurant_id);
  const removeFromCart = useCartStore(state => state.removeFromCart);
  const getCartTotal = useCartStore(state => state.getCartTotal);
  const clearCart = useCartStore(state => state.clearCart);
  const { isSignedIn } = useAuth();

  const navigate = useNavigate();
  const [address, setAddress] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [method, setMethod] = useState('UPI');
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<Modal>('none');
  const [orderId, setOrderId] = useState<number | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponResult, setCouponResult] = useState<any | null>(null);
  const [couponError, setCouponError] = useState('');
  const { data: savedAddresses = [] } = useQuery({
    queryKey: ['addresses'],
    queryFn: getAddresses,
    enabled: Boolean(isSignedIn),
  });

  const subtotal = getCartTotal();
  const deliveryFee = 40;
  const taxes = subtotal * 0.05;
  const discount = Number(couponResult?.discount || 0);
  const cashback = Number(couponResult?.cashback || 0);
  const total = Math.max(0, subtotal + deliveryFee + taxes - discount);
  const couponMutation = useMutation({
    mutationFn: (code: string) => applyCoupon(code, subtotal, deliveryFee),
    onSuccess: data => { setCouponResult(data); setCouponError(''); },
    onError: (err: any) => { setCouponError(err?.response?.data?.message || 'Coupon could not be applied'); setCouponResult(null); },
  });
  const bestCouponMutation = useMutation({
    mutationFn: () => getBestCoupon(subtotal, deliveryFee),
    onSuccess: data => {
      if (data) {
        setCouponResult({ ...data, coupon: data.coupon });
        setCouponCode(data.coupon.code);
        setCouponError('');
      } else {
        setCouponError('No offer is available for this cart yet');
      }
    },
  });

  const paymentMethods = [
    { id: 'UPI', icon: Smartphone, label: 'UPI', sub: 'PhonePe, GPay, Paytm & more' },
    { id: 'Card', icon: CreditCard, label: 'Credit / Debit Card', sub: 'Visa, Mastercard, RuPay' },
    { id: 'Cash', icon: Banknote, label: 'Cash on Delivery', sub: 'Pay when order arrives' },
    { id: 'Wallet', icon: Wallet, label: 'Digital Wallet', sub: 'Mobikwik, Ola Money & more' },
  ];

  const handleGPS = () => {
    setGpsLoading(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await res.json();
          setAddress(data.display_name || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        } catch {
          setAddress('Location detected');
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsError('Location access denied. Please enter your address manually.');
        setGpsLoading(false);
      }
    );
  };

  const handlePlaceOrder = async () => {
    setLoading(true);
    try {
      const items = cartItems.map(i => ({
        item_id: i.item_id,
        quantity: i.quantity,
        unit_price: i.price,
      }));
      const { data } = await api.post('/orders', { restaurant_id, items });
      if (data.success) {
        setOrderId(data.data.order_id);
        clearCart();
        setModal('success');
      } else {
        alert(data.error || 'Order failed');
      }
    } catch (err) {
      console.error(err);
      const errMsg = (err as any)?.response?.data?.message || (err as any)?.message || 'Unknown error';
      alert(`Order failed: ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleUpiDeepLink = (scheme: string) => {
    const link = `${scheme}?pa=cravebite@upi&pn=CraveBite&am=${total.toFixed(2)}&cu=INR&tn=CraveBite+Food+Order`;
    window.location.href = link;
    // After deep link, simulate order placement (since UPI verification needs a real payment gateway)
    setTimeout(() => handlePlaceOrder(), 2500);
  };

  const labelIcon = (label: string) => {
    if (label === 'Home') return <Home className="w-4 h-4" />;
    if (label === 'Work') return <Briefcase className="w-4 h-4" />;
    return <MapPin className="w-4 h-4" />;
  };

  // When "Place Order" is clicked
  const onClickPlaceOrder = () => {
    if (!isSignedIn) { navigate('/login'); return; }
    if (!address.trim()) {
      setModal('address');
    } else {
      setModal('payment');
    }
  };

  // ─── Empty Cart ──────────────────────────────────────────────────────────
  if (cartItems.length === 0 && modal !== 'success') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-40 h-40 mb-8 opacity-20">
          <ShoppingBag className="w-full h-full" strokeWidth={0.8} />
        </div>
        <h2 className="text-3xl font-bold mb-4">Your cart is empty</h2>
        <p className="text-theme-secondary mb-8">Looks like you haven't added anything yet.</p>
        <button onClick={() => navigate('/restaurants')} className="bg-[#d97706] text-white px-8 py-3 rounded-xl font-bold hover:bg-[#f59e0b] transition-colors">
          Explore Restaurants
        </button>
      </div>
    );
  }

  return (
    <>
      {/* ─── Original Cart Layout ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Order Summary */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-2xl font-bold">Order Summary</h2>
          <div className="glass-card p-6 space-y-4">
            {cartItems.map(item => (
              <motion.div layout key={item.item_id} className="flex items-center justify-between border-b border-white/5 pb-4 last:border-0 last:pb-0">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-white/10">
                    {item.image_url && <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-lg">{item.name}</h4>
                    <p className="text-theme-secondary">₹{Number(item.price).toFixed(2)} x {item.quantity}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <p className="font-bold text-lg">₹{(parseFloat(item.price) * item.quantity).toFixed(2)}</p>
                  <button onClick={() => removeFromCart(item.item_id)} className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Delivery Details preview */}
          <h2 className="text-2xl font-bold pt-4">Delivery Details</h2>
          <div className="glass-card p-6">
            {address ? (
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <MapPin className="w-5 h-5 text-[#d97706] mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm text-[#d97706] mb-1">Delivery Address</p>
                    <p className="text-sm text-theme-secondary leading-relaxed">{address}</p>
                  </div>
                </div>
                <button onClick={() => setModal('address')} className="text-xs text-[#d97706] flex items-center space-x-1 hover:underline flex-shrink-0 ml-4">
                  <Edit2 className="w-3 h-3" />
                  <span>Change</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setModal('address')}
                className="w-full flex items-center space-x-3 text-theme-secondary hover:text-[#d97706] transition-colors"
              >
                <MapPin className="w-5 h-5" />
                <span className="text-sm">Add delivery address</span>
                <ChevronRight className="w-4 h-4 ml-auto" />
              </button>
            )}
          </div>
        </div>

        {/* Payment & Checkout */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold">Payment Method</h2>
          <div className="glass-card p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Offers & coupons</h3>
              <button onClick={() => bestCouponMutation.mutate()} className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                Auto-apply best
              </button>
            </div>
            <div className="flex gap-2">
              <input
                value={couponCode}
                onChange={event => setCouponCode(event.target.value.toUpperCase())}
                placeholder="PROMO CODE"
                className="theme-input rounded-xl px-3 py-2 text-sm flex-1"
              />
              <button
                onClick={() => couponMutation.mutate(couponCode)}
                disabled={!couponCode || couponMutation.isPending}
                className="px-4 rounded-xl text-white text-sm font-bold disabled:opacity-50"
                style={{ background: 'var(--accent)' }}
              >
                Apply
              </button>
            </div>
            {couponResult && (
              <div className="text-sm rounded-xl p-3" style={{ background: 'rgba(34,197,94,0.12)', color: '#4ade80' }}>
                {couponResult.coupon?.code} applied. Saved ₹{discount.toFixed(2)}
                {cashback > 0 && ` + ₹${cashback.toFixed(0)} cashback`}
                {couponResult.free_delivery && ' + free delivery'}
              </div>
            )}
            {couponError && <p className="text-xs text-red-400">{couponError}</p>}
          </div>
          <div className="glass-card p-6 space-y-3">
            {paymentMethods.map(pm => {
              const Icon = pm.icon;
              return (
                <button
                  key={pm.id}
                  onClick={() => setMethod(pm.id)}
                  className={`w-full flex items-center space-x-3 p-4 rounded-xl border transition-all ${
                    method === pm.id
                      ? 'border-[#d97706] bg-[#d97706]/10 text-[#d97706]'
                      : 'border-theme bg-theme-card text-theme-secondary hover:border-[#d97706]/50'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{pm.label}</span>
                </button>
              );
            })}
          </div>

          <div className="glass-card p-6">
            <div className="space-y-3 mb-6 pb-6 border-b border-white/10">
              <div className="flex justify-between text-theme-secondary">
                <span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-theme-secondary">
                <span>Delivery Fee</span><span>₹{deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-theme-secondary">
                <span>Taxes</span><span>₹{taxes.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-400">
                  <span>Coupon discount</span><span>-₹{discount.toFixed(2)}</span>
                </div>
              )}
              {cashback > 0 && (
                <div className="flex justify-between text-green-400">
                  <span>Wallet cashback</span><span>₹{cashback.toFixed(2)}</span>
                </div>
              )}
            </div>
            <div className="flex justify-between text-xl font-bold mb-8">
              <span>Total</span>
              <span className="text-[#d97706]">₹{total.toFixed(2)}</span>
            </div>

            <button
              onClick={onClickPlaceOrder}
              disabled={loading}
              className="w-full bg-[#d97706] text-white p-4 rounded-xl font-bold text-lg hover:bg-[#f59e0b] transition-colors shadow-[0_5px_20px_rgba(217,119,6,0.4)] disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
            >
              {loading ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Place Order'}
            </button>
          </div>
        </div>
      </div>

      {/* ─── Modals ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {modal !== 'none' && modal !== 'success' && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
            style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
            onClick={(e) => { if (e.target === e.currentTarget) setModal('none'); }}
          >
            <motion.div
              key="sheet"
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 sm:p-8"
              style={{ background: 'var(--bg-card, #1a1a1a)', maxHeight: '90vh', overflowY: 'auto' }}
              onClick={e => e.stopPropagation()}
            >

              {/* ── ADDRESS MODAL ── */}
              {modal === 'address' && (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold">Delivery Address</h3>
                    <button onClick={() => setModal('none')} className="p-2 rounded-full hover:border-[#d97706]/50 transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* GPS Button */}
                  <button
                    onClick={handleGPS}
                    disabled={gpsLoading}
                    className="w-full flex items-center space-x-4 p-4 rounded-2xl border border-[#d97706]/40 hover:border-[#d97706] bg-[#d97706]/5 mb-5 transition-all"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#d97706]/20 flex items-center justify-center flex-shrink-0">
                      {gpsLoading ? <Loader2 className="w-5 h-5 text-[#d97706] animate-spin" /> : <Navigation className="w-5 h-5 text-[#d97706]" />}
                    </div>
                    <div className="text-left flex-1">
                      <p className="font-semibold text-sm">Use current location</p>
                      <p className="text-xs text-theme-secondary">Auto-detect via GPS</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-theme-secondary" />
                  </button>

                  {gpsError && <p className="text-red-400 text-xs mb-3">{gpsError}</p>}

                  {savedAddresses.length > 0 && (
                    <div className="mb-5">
                      <p className="text-xs font-medium text-theme-secondary mb-2">Saved addresses</p>
                      <div className="flex gap-2 flex-wrap">
                        {savedAddresses.map(addr => (
                          <button
                            key={addr.address_id}
                            onClick={() => setAddress(addr.address_line)}
                            className="flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-all"
                            style={{
                              borderColor: address === addr.address_line ? 'var(--accent)' : 'var(--border-color)',
                              background: address === addr.address_line ? 'rgba(217,119,6,0.12)' : 'var(--bg-card)',
                              color: address === addr.address_line ? 'var(--accent)' : 'var(--text-secondary)',
                            }}
                          >
                            {labelIcon(addr.label)}
                            <span>{addr.label}</span>
                            {addr.is_default && (
                              <span className="text-xs px-1.5 rounded" style={{ background: 'rgba(217,119,6,0.18)', color: 'var(--accent)' }}>
                                Default
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center space-x-3 mb-4">
                    <div className="flex-1 h-px bg-white/10" />
                    <span className="text-xs text-theme-muted">or type manually</span>
                    <div className="flex-1 h-px bg-white/10" />
                  </div>

                  <label className="block text-xs font-medium text-theme-secondary mb-2">Delivery Address</label>
                  <textarea
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="Flat/House No., Street Name, Area, City..."
                    rows={3}
                    className="w-full theme-input rounded-xl p-4 text-sm focus:outline-none focus:border-[#d97706] transition-colors resize-none mb-5"
                  />

                  <button
                    onClick={() => { if (!address.trim()) return; setModal('payment'); }}
                    disabled={!address.trim()}
                    className="w-full bg-[#d97706] text-white py-4 rounded-xl font-bold hover:bg-[#f59e0b] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Confirm Address
                  </button>
                </>
              )}

              {/* ── PAYMENT MODAL ── */}
              {modal === 'payment' && (
                <>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-xl font-bold">Choose Payment</h3>
                    <button onClick={() => setModal('none')} className="p-2 rounded-full hover:border-[#d97706]/50 transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Address pill */}
                  <button onClick={() => setModal('address')} className="flex items-center space-x-2 text-xs text-theme-secondary hover:text-[#d97706] transition-colors mb-5 group">
                    <MapPin className="w-3 h-3 group-hover:text-[#d97706]" />
                    <span className="truncate max-w-xs">{address}</span>
                    <Edit2 className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>

                  {/* Bill summary */}
                  <div className="rounded-2xl p-4 mb-5 border border-white/10 space-y-2 text-sm" style={{ background: 'rgba(255,255,255,0.03)' }}>
                    <div className="flex justify-between text-theme-secondary"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
                    <div className="flex justify-between text-theme-secondary"><span>Delivery Fee</span><span>₹{deliveryFee.toFixed(2)}</span></div>
                    <div className="flex justify-between text-theme-secondary"><span>Taxes</span><span>₹{taxes.toFixed(2)}</span></div>
                    {discount > 0 && <div className="flex justify-between text-green-400"><span>Coupon</span><span>-₹{discount.toFixed(2)}</span></div>}
                    <div className="flex justify-between font-bold text-base pt-2 border-t border-white/10">
                      <span>Total</span>
                      <span className="text-[#d97706]">₹{total.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Payment options */}
                  <div className="space-y-3 mb-5">
                    {paymentMethods.map(pm => {
                      const Icon = pm.icon;
                      return (
                        <button
                          key={pm.id}
                          onClick={() => setMethod(pm.id)}
                          className={`w-full flex items-center space-x-4 p-4 rounded-2xl border transition-all ${
                            method === pm.id
                              ? 'border-[#d97706] bg-[#d97706]/10'
                              : 'border-white/10 hover:bg-white/5'
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${method === pm.id ? 'bg-[#d97706]/20' : 'bg-white/10'}`}>
                            <Icon className={`w-5 h-5 ${method === pm.id ? 'text-[#d97706]' : 'text-theme-secondary'}`} />
                          </div>
                          <div className="text-left flex-1">
                            <p className={`font-semibold text-sm ${method === pm.id ? 'text-[#d97706]' : 'text-theme-primary'}`}>{pm.label}</p>
                            <p className="text-xs text-theme-secondary">{pm.sub}</p>
                          </div>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${method === pm.id ? 'border-[#d97706]' : 'border-white/20'}`}>
                            {method === pm.id && <div className="w-2.5 h-2.5 rounded-full bg-[#d97706]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Security */}
                  <div className="flex items-center justify-center space-x-2 text-xs text-theme-muted mb-5">
                    <Shield className="w-3.5 h-3.5" />
                    <span>100% Secure & Encrypted Payment</span>
                  </div>

                  <button
                    onClick={() => {
                      if (method === 'UPI') { setModal('upi'); return; }
                      handlePlaceOrder();
                    }}
                    disabled={loading}
                    className="w-full bg-[#d97706] text-white py-4 rounded-xl font-bold hover:bg-[#f59e0b] transition-colors shadow-[0_5px_20px_rgba(217,119,6,0.4)] disabled:opacity-50 flex items-center justify-center space-x-2"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <span>Pay ₹{total.toFixed(2)}</span>
                    )}
                  </button>
                </>
              )}

              {/* ── UPI APPS MODAL ── */}
              {modal === 'upi' && (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold">Pay with UPI</h3>
                    <button onClick={() => setModal('payment')} className="p-2 rounded-full hover:border-[#d97706]/50 transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="rounded-2xl p-4 mb-6 text-center border border-white/10" style={{ background: 'rgba(255,255,255,0.03)' }}>
                    <p className="text-sm text-theme-secondary mb-1">Amount to pay</p>
                    <p className="text-3xl font-bold text-[#d97706]">₹{total.toFixed(2)}</p>
                  </div>

                  <p className="text-sm text-theme-secondary mb-4">Select your preferred UPI app</p>
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    {UPI_APPS.map(app => (
                      <motion.button
                        key={app.name}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => handleUpiDeepLink(app.scheme)}
                        className="p-5 rounded-2xl flex flex-col items-center space-y-2 border border-white/10 hover:border-[#d97706]/60 hover:bg-[#d97706]/5 transition-all"
                      >
                        <span className="text-4xl">{app.emoji}</span>
                        <span className="font-semibold text-sm">{app.name}</span>
                      </motion.button>
                    ))}
                  </div>
                  <p className="text-xs text-center text-theme-muted">You'll be redirected to your UPI app to complete payment securely.</p>
                </>
              )}

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── SUCCESS OVERLAY ──────────────────────────────────────────────────── */}
      <AnimatePresence>
        {modal === 'success' && (
          <motion.div
            key="success"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)' }}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              className="w-full max-w-sm rounded-3xl p-8 text-center"
              style={{ background: 'var(--bg-card, #1a1a1a)' }}
            >
              {/* Tick Animation */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 15 }}
                className="w-28 h-28 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6"
              >
                <CheckCircle className="w-16 h-16 text-green-400" strokeWidth={1.5} />
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                <h3 className="text-2xl font-bold mb-2">Order Placed! 🎉</h3>
                <p className="text-theme-secondary text-sm mb-1">Your food is being prepared.</p>
                {orderId && <p className="text-xs text-[#d97706] font-medium mb-4">Order #{orderId}</p>}
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
                className="rounded-2xl p-4 mb-6 flex items-center space-x-3 border border-white/10"
                style={{ background: 'rgba(255,255,255,0.03)' }}
              >
                <Clock className="w-5 h-5 text-[#d97706] flex-shrink-0" />
                <div className="text-left">
                  <p className="font-semibold text-sm">Estimated Delivery</p>
                  <p className="text-theme-secondary text-xs">30–45 minutes</p>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9 }}
                className="flex gap-3"
              >
                {orderId && (
                  <button onClick={() => navigate(`/track/${orderId}`)} className="flex-1 bg-[#d97706] text-white py-3 rounded-xl font-bold text-sm hover:bg-[#f59e0b] transition-colors">
                    Track Order
                  </button>
                )}
                <button onClick={() => navigate('/restaurants')} className="flex-1 border border-white/20 text-white py-3 rounded-xl font-medium text-sm hover:bg-white/5 transition-colors">
                  Continue
                </button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
