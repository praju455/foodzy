import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../store/cartStore';
import { useAuth } from '@clerk/clerk-react';
import { api } from '../api/axiosInstance';
import {
  Trash2, CreditCard, Banknote, Wallet, Smartphone,
  MapPin, Navigation, CheckCircle, Loader2, ChevronRight,
  ShoppingBag, Clock, Shield, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// UPI app deep links
const UPI_APPS = [
  {
    name: 'PhonePe',
    color: '#5f259f',
    icon: '🟣',
    scheme: 'phonepe://pay',
  },
  {
    name: 'Google Pay',
    color: '#4285F4',
    icon: '🔵',
    scheme: 'tez://upi/pay',
  },
  {
    name: 'Paytm',
    color: '#00BAF2',
    icon: '🔷',
    scheme: 'paytmmp://pay',
  },
  {
    name: 'BHIM',
    color: '#FF6B35',
    icon: '🟠',
    scheme: 'upi://pay',
  },
];

type Step = 'cart' | 'address' | 'payment' | 'upi-apps' | 'success';

export default function Cart() {
  const cartItems = useCartStore(state => state.items);
  const restaurant_id = useCartStore(state => state.restaurant_id);
  const removeFromCart = useCartStore(state => state.removeFromCart);
  const getCartTotal = useCartStore(state => state.getCartTotal);
  const clearCart = useCartStore(state => state.clearCart);
  const { isSignedIn } = useAuth();

  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('cart');
  const [address, setAddress] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [method, setMethod] = useState('');
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);

  const subtotal = getCartTotal();
  const deliveryFee = 40;
  const taxes = subtotal * 0.05;
  const total = subtotal + deliveryFee + taxes;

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
          const addr = data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
          setAddress(addr);
        } catch {
          setAddress('Location detected successfully');
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsError('Location access denied. Please type your address.');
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

      const { data } = await api.post('/orders', {
        restaurant_id,
        items,
      });

      if (data.success) {
        setOrderId(data.data.order_id);
        clearCart();
        setStep('success');
      } else {
        alert(data.error || 'Order failed');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpiDeepLink = (scheme: string) => {
    const upiId = 'cravebite@upi';
    const link = `${scheme}?pa=${upiId}&pn=CraveBite&am=${total.toFixed(2)}&cu=INR&tn=CraveBite+Order`;
    window.location.href = link;
    // After UPI redirect attempt, wait and simulate success (since we can't verify in a mini project)
    setTimeout(() => {
      handlePlaceOrder();
    }, 2500);
  };

  if (cartItems.length === 0 && step !== 'success') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-40 h-40 mb-8 opacity-20">
          <ShoppingBag className="w-full h-full" strokeWidth={0.8} />
        </div>
        <h2 className="text-3xl font-bold mb-4">Your cart is empty</h2>
        <p className="text-gray-400 mb-8">Looks like you haven't added anything yet.</p>
        <button onClick={() => navigate('/restaurants')} className="bg-[#d97706] text-white px-8 py-3 rounded-xl font-bold hover:bg-[#f59e0b] transition-colors">
          Explore Restaurants
        </button>
      </div>
    );
  }

  // ─── SUCCESS SCREEN ────────────────────────────────────────────────────────
  if (step === 'success') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="w-32 h-32 rounded-full bg-green-500/20 flex items-center justify-center mb-6"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
          >
            <CheckCircle className="w-20 h-20 text-green-400" strokeWidth={1.5} />
          </motion.div>
        </motion.div>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-3xl font-bold mb-2 text-white"
        >
          Order Placed! 🎉
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="text-gray-400 mb-2"
        >
          Your food is being prepared.
        </motion.p>
        {orderId && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="text-sm text-[#d97706] font-medium mb-8"
          >
            Order #{orderId}
          </motion.p>
        )}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="glass-card p-4 rounded-2xl flex items-center space-x-3 mb-8 w-full"
        >
          <Clock className="w-5 h-5 text-[#d97706] flex-shrink-0" />
          <div className="text-left">
            <p className="font-semibold text-sm">Estimated Delivery</p>
            <p className="text-gray-400 text-sm">30–45 minutes</p>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1 }}
          className="flex gap-3 w-full"
        >
          {orderId && (
            <button
              onClick={() => navigate(`/track/${orderId}`)}
              className="flex-1 bg-[#d97706] text-white px-6 py-3 rounded-xl font-bold hover:bg-[#f59e0b] transition-colors"
            >
              Track Order
            </button>
          )}
          <button
            onClick={() => navigate('/restaurants')}
            className="flex-1 border border-white/20 text-white px-6 py-3 rounded-xl font-medium hover:bg-white/5 transition-colors"
          >
            Back to Home
          </button>
        </motion.div>
      </div>
    );
  }

  // ─── UPI APPS PICKER ───────────────────────────────────────────────────────
  if (step === 'upi-apps') {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Pay with UPI</h2>
          <button onClick={() => setStep('payment')} className="p-2 rounded-full hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="glass-card p-6 mb-4">
          <p className="text-gray-400 text-sm mb-1">Amount to pay</p>
          <p className="text-3xl font-bold text-[#d97706]">₹{total.toFixed(2)}</p>
        </div>
        <p className="text-gray-400 text-sm mb-4">Select your UPI app</p>
        <div className="grid grid-cols-2 gap-4 mb-6">
          {UPI_APPS.map(app => (
            <motion.button
              key={app.name}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleUpiDeepLink(app.scheme)}
              className="glass-card p-5 rounded-2xl flex flex-col items-center space-y-3 border border-white/10 hover:border-[#d97706]/50 transition-all"
            >
              <span className="text-4xl">{app.icon}</span>
              <span className="font-semibold text-sm">{app.name}</span>
            </motion.button>
          ))}
        </div>
        <div className="glass-card p-4 rounded-xl border border-white/10">
          <p className="text-xs text-gray-400 text-center">
            You will be redirected to your UPI app to complete the payment securely.
          </p>
        </div>
      </div>
    );
  }

  // ─── ADDRESS STEP ──────────────────────────────────────────────────────────
  if (step === 'address') {
    return (
      <div className="max-w-lg mx-auto py-4">
        {/* Progress */}
        <div className="flex items-center space-x-2 mb-8">
          {['cart', 'address', 'payment'].map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                ['cart', 'address', 'payment'].indexOf(step) >= i
                  ? 'bg-[#d97706] text-white'
                  : 'bg-white/10 text-gray-400'
              }`}>
                {i + 1}
              </div>
              {i < 2 && <div className={`h-0.5 w-12 mx-1 transition-colors ${
                ['cart', 'address', 'payment'].indexOf(step) > i ? 'bg-[#d97706]' : 'bg-white/10'
              }`} />}
            </div>
          ))}
          <div className="ml-2 text-sm text-gray-400">Delivery Address</div>
        </div>

        <h2 className="text-2xl font-bold mb-6">Where should we deliver?</h2>

        {/* GPS Button */}
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={handleGPS}
          disabled={gpsLoading}
          className="w-full glass-card p-4 rounded-2xl flex items-center space-x-4 mb-4 border border-[#d97706]/30 hover:border-[#d97706] transition-all"
        >
          <div className="w-10 h-10 rounded-full bg-[#d97706]/20 flex items-center justify-center flex-shrink-0">
            {gpsLoading ? (
              <Loader2 className="w-5 h-5 text-[#d97706] animate-spin" />
            ) : (
              <Navigation className="w-5 h-5 text-[#d97706]" />
            )}
          </div>
          <div className="text-left">
            <p className="font-semibold">Use current location</p>
            <p className="text-sm text-gray-400">Auto-detect via GPS</p>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 ml-auto" />
        </motion.button>

        {gpsError && (
          <p className="text-red-400 text-sm mb-3 px-1">{gpsError}</p>
        )}

        <div className="relative mb-2">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/10" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-3 text-gray-400" style={{ background: 'var(--bg-primary, #0f0f0f)' }}>or enter manually</span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl mb-6">
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-400 mb-3">
            <MapPin className="w-4 h-4" />
            <span>Delivery Address</span>
          </label>
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House/Flat No., Street, Area, City..."
            className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white placeholder-gray-500 focus:outline-none focus:border-[#d97706] transition-colors resize-none"
            rows={3}
          />
        </div>

        <button
          onClick={() => { if (address.trim()) setStep('payment'); else alert('Please enter or detect your address'); }}
          className="w-full bg-[#d97706] text-white py-4 rounded-xl font-bold text-lg hover:bg-[#f59e0b] transition-colors shadow-[0_5px_20px_rgba(217,119,6,0.4)]"
        >
          Continue to Payment →
        </button>
      </div>
    );
  }

  // ─── PAYMENT STEP ──────────────────────────────────────────────────────────
  if (step === 'payment') {
    const paymentMethods = [
      { id: 'UPI', icon: '📱', label: 'UPI', sub: 'PhonePe, GPay, Paytm & more' },
      { id: 'Card', icon: '💳', label: 'Credit / Debit Card', sub: 'Visa, Mastercard, RuPay' },
      { id: 'Cash', icon: '💵', label: 'Cash on Delivery', sub: 'Pay when your order arrives' },
      { id: 'Wallet', icon: '👛', label: 'Digital Wallet', sub: 'Mobikwik, Ola Money & more' },
    ];

    return (
      <div className="max-w-lg mx-auto py-4">
        {/* Progress */}
        <div className="flex items-center space-x-2 mb-8">
          {['cart', 'address', 'payment'].map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                ['cart', 'address', 'payment'].indexOf(step) >= i
                  ? 'bg-[#d97706] text-white'
                  : 'bg-white/10 text-gray-400'
              }`}>
                {i + 1}
              </div>
              {i < 2 && <div className={`h-0.5 w-12 mx-1 transition-colors ${
                ['cart', 'address', 'payment'].indexOf(step) > i ? 'bg-[#d97706]' : 'bg-white/10'
              }`} />}
            </div>
          ))}
          <div className="ml-2 text-sm text-gray-400">Payment</div>
        </div>

        <h2 className="text-2xl font-bold mb-2">Choose Payment</h2>
        <p className="text-sm text-gray-400 mb-6 flex items-center space-x-1">
          <MapPin className="w-3 h-3" />
          <span className="truncate">{address.substring(0, 60)}{address.length > 60 ? '...' : ''}</span>
          <button onClick={() => setStep('address')} className="text-[#d97706] underline text-xs ml-1 flex-shrink-0">Change</button>
        </p>

        {/* Order Total Card */}
        <div className="glass-card p-5 rounded-2xl mb-5 border border-white/10">
          <div className="space-y-2 text-sm mb-4 pb-4 border-b border-white/10">
            <div className="flex justify-between text-gray-400"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between text-gray-400"><span>Delivery Fee</span><span>₹{deliveryFee.toFixed(2)}</span></div>
            <div className="flex justify-between text-gray-400"><span>Taxes & Charges</span><span>₹{taxes.toFixed(2)}</span></div>
          </div>
          <div className="flex justify-between text-xl font-bold">
            <span>Total</span>
            <span className="text-[#d97706]">₹{total.toFixed(2)}</span>
          </div>
        </div>

        {/* Payment Options */}
        <div className="space-y-3 mb-6">
          {paymentMethods.map(pm => (
            <motion.button
              key={pm.id}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setMethod(pm.id)}
              className={`w-full flex items-center space-x-4 p-4 rounded-2xl border transition-all ${
                method === pm.id
                  ? 'border-[#d97706] bg-[#d97706]/10'
                  : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
            >
              <span className="text-2xl">{pm.icon}</span>
              <div className="text-left flex-1">
                <p className={`font-semibold ${method === pm.id ? 'text-[#d97706]' : 'text-white'}`}>{pm.label}</p>
                <p className="text-xs text-gray-400">{pm.sub}</p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                method === pm.id ? 'border-[#d97706]' : 'border-white/20'
              }`}>
                {method === pm.id && <div className="w-2.5 h-2.5 rounded-full bg-[#d97706]" />}
              </div>
            </motion.button>
          ))}
        </div>

        {/* Security Note */}
        <div className="flex items-center space-x-2 text-xs text-gray-500 mb-6">
          <Shield className="w-4 h-4" />
          <span>Your payment is 100% secure & encrypted</span>
        </div>

        {/* CTA */}
        <button
          disabled={!method || loading}
          onClick={() => {
            if (method === 'UPI') setStep('upi-apps');
            else handlePlaceOrder();
          }}
          className="w-full bg-[#d97706] text-white py-4 rounded-xl font-bold text-lg hover:bg-[#f59e0b] transition-colors shadow-[0_5px_20px_rgba(217,119,6,0.4)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
        >
          {loading ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <>
              <span>Pay ₹{total.toFixed(2)}</span>
              <ChevronRight className="w-5 h-5" />
            </>
          )}
        </button>
      </div>
    );
  }

  // ─── CART STEP (default) ───────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Your Cart</h2>

      <div className="glass-card p-6 space-y-4 mb-6">
        {cartItems.map(item => (
          <motion.div layout key={item.item_id} className="flex items-center justify-between border-b border-white/5 pb-4 last:border-0 last:pb-0">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-white/10 flex-shrink-0">
                {item.image_url && <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />}
              </div>
              <div>
                <h4 className="font-bold">{item.name}</h4>
                <p className="text-gray-400 text-sm">₹{Number(item.price).toFixed(2)} × {item.quantity}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <p className="font-bold">₹{(parseFloat(item.price) * item.quantity).toFixed(2)}</p>
              <button onClick={() => removeFromCart(item.item_id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Price Summary */}
      <div className="glass-card p-6 rounded-2xl mb-6">
        <div className="space-y-2 text-sm mb-4 pb-4 border-b border-white/10">
          <div className="flex justify-between text-gray-400"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
          <div className="flex justify-between text-gray-400"><span>Delivery Fee</span><span>₹{deliveryFee.toFixed(2)}</span></div>
          <div className="flex justify-between text-gray-400"><span>Taxes</span><span>₹{taxes.toFixed(2)}</span></div>
        </div>
        <div className="flex justify-between text-xl font-bold mb-6">
          <span>Total</span>
          <span className="text-[#d97706]">₹{total.toFixed(2)}</span>
        </div>

        <button
          onClick={() => {
            if (!isSignedIn) { navigate('/login'); return; }
            setStep('address');
          }}
          className="w-full bg-[#d97706] text-white py-4 rounded-xl font-bold text-lg hover:bg-[#f59e0b] transition-colors shadow-[0_5px_20px_rgba(217,119,6,0.4)] flex items-center justify-center space-x-2"
        >
          <span>Proceed to Checkout</span>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
