import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  ChevronDown,
  Heart,
  Home,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  X,
  Navigation,
  CreditCard,
} from 'lucide-react';
import { useOrderHistory } from '../hooks/useOrders';
import { useCartStore } from '../store/cartStore';
import { api } from '../api/axiosInstance';
import { deleteAddress, getAddresses, saveAddress, setDefaultAddress } from '../api/address.api';
import { getFavourites } from '../api/favourite.api';
import { getWallet } from '../api/support.api';
import RestaurantCard from '../components/RestaurantCard';
import ReviewModal from '../components/ReviewModal';

const PROFILE_TABS = ['Orders', 'Addresses', 'Favourites'] as const;

const STATUS_COLORS: Record<string, string> = {
  Placed: '#f59e0b',
  Confirmed: '#3b82f6',
  Preparing: '#8b5cf6',
  'Out for Delivery': '#10b981',
  Delivered: '#22c55e',
  Cancelled: '#f87171',
};

/* ─── Order Detail Drawer ─────────────────────────────────────────────────── */
function OrderDetailDrawer({
  order,
  onClose,
  onReorder,
  onTrack,
  onReview,
  onDownload,
}: {
  order: any;
  onClose: () => void;
  onReorder: (id: number) => void;
  onTrack: (id: number) => void;
  onReview: (order: any) => void;
  onDownload: (order: any) => void;
}) {
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['orderItems', order.order_id],
    queryFn: async () => {
      const res = await api.get(`/orders/${order.order_id}/items`);
      return res.data.data;
    },
  });

  const statusColor = STATUS_COLORS[order.status] ?? '#d97706';

  // Render into document.body via a portal so the navbar's stacking context
  // (z-50 on sticky <nav>) cannot overlap the drawer.
  return createPortal(
    <>
      {/* Backdrop */}
      <motion.div
        className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      {/* Drawer panel */}
      <motion.div
        className="fixed right-0 top-0 bottom-0 z-[61] w-full max-w-md flex flex-col overflow-hidden shadow-2xl"
        style={{ background: 'var(--bg-secondary)', borderLeft: '1px solid var(--border-color)' }}
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 260 }}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
              Order #{order.order_id}
            </p>
            <h2 className="text-xl font-black">{order.restaurant_name}</h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {new Date(order.created_at).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-bold px-3 py-1.5 rounded-full"
              style={{ background: `${statusColor}22`, color: statusColor, border: `1px solid ${statusColor}55` }}
            >
              {order.status.toUpperCase()}
            </span>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Meta row */}
        <div
          className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-6 py-3 border-b"
          style={{ borderColor: 'var(--border-color)', background: 'rgba(0,0,0,0.12)' }}
        >
          {order.address_line && (
            <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-red-400" />
              {order.address_line}
            </span>
          )}
          <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <CreditCard className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--accent)' }} />
            {order.payment_method}
            <span className="opacity-50">({order.payment_status})</span>
          </span>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
          {isLoading ? (
            <div className="space-y-3 pt-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="w-14 h-14 rounded-xl flex-shrink-0" style={{ background: 'var(--bg-card)' }} />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 rounded w-2/3" style={{ background: 'var(--bg-card)' }} />
                    <div className="h-3 rounded w-1/3" style={{ background: 'var(--bg-card)' }} />
                  </div>
                  <div className="h-4 rounded w-12" style={{ background: 'var(--bg-card)' }} />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="text-center py-10 text-sm" style={{ color: 'var(--text-muted)' }}>No item details found.</p>
          ) : (
            items.map((item: any, idx: number) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-3 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
              >
                {/* Food image / emoji fallback */}
                <div className="relative flex-shrink-0">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} className="w-14 h-14 rounded-xl object-cover" />
                  ) : (
                    <div
                      className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl"
                      style={{ background: 'rgba(217,119,6,0.1)' }}
                    >
                      🍽️
                    </div>
                  )}
                  {/* Veg / Non-veg indicator */}
                  <span
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-sm border-2 flex items-center justify-center"
                    style={{
                      borderColor: item.is_veg ? '#22c55e' : '#f87171',
                      background: 'var(--bg-secondary)',
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: item.is_veg ? '#22c55e' : '#f87171' }}
                    />
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm leading-tight truncate">{item.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {item.quantity} × ₹{Number(item.unit_price).toFixed(0)}
                  </p>
                </div>

                <p className="font-bold text-sm flex-shrink-0" style={{ color: 'var(--accent)' }}>
                  ₹{(item.quantity * Number(item.unit_price)).toFixed(0)}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Total + Actions */}
        <div className="border-t p-5 space-y-4" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center justify-between">
            <span className="font-black text-lg">Total</span>
            <span className="font-black text-xl">₹{Number(order.total_amount).toFixed(2)}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {order.status === 'Out for Delivery' && (
              <button
                onClick={() => onTrack(order.order_id)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold text-white transition-all hover:opacity-90"
                style={{ background: 'var(--accent)' }}
              >
                <Navigation className="w-3.5 h-3.5" /> Track order
              </button>
            )}
            <button
              onClick={() => onReorder(order.order_id)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold border transition-colors hover:bg-white/5"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> Order again
            </button>
            {order.status === 'Delivered' && (
              <button
                onClick={() => onReview(order)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold border transition-colors hover:bg-white/5"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              >
                <Star className="w-3.5 h-3.5" /> Rate
              </button>
            )}
            <button
              onClick={() => onDownload(order)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold border transition-colors hover:bg-white/5"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
            >
              Invoice
            </button>
          </div>
        </div>
      </motion.div>
    </>,
    document.body
  );
}

/* ─── Main Profile Page ────────────────────────────────────────────────────── */
export default function Profile() {
  const { user } = useUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: orders = [], isLoading: loading } = useOrderHistory();
  const { data: addresses = [] } = useQuery({ queryKey: ['addresses'], queryFn: getAddresses });
  const { data: favourites = [] } = useQuery({ queryKey: ['favourites'], queryFn: getFavourites });
  const { data: walletData } = useQuery({ queryKey: ['wallet'], queryFn: getWallet });
  const addToCart = useCartStore(state => state.addToCart);
  const clearCart = useCartStore(state => state.clearCart);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<(typeof PROFILE_TABS)[number]>('Orders');
  const [reviewingOrder, setReviewingOrder] = useState<any | null>(null);
  const [newAddress, setNewAddress] = useState({ label: 'Home', address_line: '', is_default: false });

  const deleteMutation = useMutation({
    mutationFn: deleteAddress,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['addresses'] }),
  });
  const defaultMutation = useMutation({
    mutationFn: setDefaultAddress,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['addresses'] }),
  });
  const saveMutation = useMutation({
    mutationFn: saveAddress,
    onSuccess: () => {
      setNewAddress({ label: 'Home', address_line: '', is_default: false });
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
    },
  });

  const handleReorder = async (orderId: number) => {
    const res = await api.get(`/orders/${orderId}/items`);
    const items = res.data.data;
    if (!items.length) return;
    clearCart();
    items.forEach((item: any) => {
      for (let i = 0; i < item.quantity; i += 1) {
        addToCart({
          item_id: item.item_id,
          restaurant_id: item.restaurant_id,
          name: item.name,
          description: item.description,
          price: item.price,
          category: item.category,
          is_veg: item.is_veg,
          is_available: item.is_available,
          image_url: item.image_url,
        }, item.restaurant_id);
      }
    });
    navigate('/cart');
  };

  const submitAddress = () => {
    if (!newAddress.address_line.trim()) return;
    saveMutation.mutate(newAddress);
  };

  const downloadInvoice = (order: any) => {
    const lines = [
      'CraveBite Invoice',
      `Order #${order.order_id}`,
      `Restaurant: ${order.restaurant_name}`,
      `Date: ${new Date(order.created_at).toLocaleString()}`,
      `Payment: ${order.payment_method} (${order.payment_status})`,
      `Status: ${order.status}`,
      `Total: Rs. ${Number(order.total_amount).toFixed(2)}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cravebite-invoice-${order.order_id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="text-center py-20 text-xl animate-pulse">Loading Profile...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">

      {/* User card */}
      <div className="glass-card p-8 flex flex-col sm:flex-row sm:items-center gap-6">
        <div
          className="w-24 h-24 rounded-full flex items-center justify-center text-4xl font-bold border-4 border-white/10 uppercase text-white"
          style={{ background: 'var(--accent)', boxShadow: '0 0 20px var(--accent-shadow)' }}
        >
          {user?.firstName?.charAt(0) || user?.fullName?.charAt(0) || 'U'}
        </div>
        <div>
          <h1 className="text-3xl font-bold">{user?.fullName || 'User'}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>{user?.primaryEmailAddress?.emailAddress}</p>
          <p className="text-sm mt-2" style={{ color: 'var(--accent)' }}>
            Wallet credits: ₹{Number(walletData?.wallet?.balance || 0).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b overflow-x-auto" style={{ borderColor: 'var(--border-color)' }}>
        {PROFILE_TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="px-5 py-3 text-sm font-semibold border-b-2 transition-colors"
            style={{
              borderColor: activeTab === tab ? 'var(--accent)' : 'transparent',
              color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ─── Orders ─── */}
      {activeTab === 'Orders' && (
        <section className="space-y-3">
          <h2 className="text-2xl font-bold">Order History</h2>
          {orders.length === 0 ? (
            <div className="text-center py-12 glass-card">
              <Package className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-muted)' }} />
              <p className="text-xl" style={{ color: 'var(--text-secondary)' }}>No orders placed yet.</p>
            </div>
          ) : (
            orders.map(order => {
              const statusColor = STATUS_COLORS[order.status] ?? '#d97706';
              return (
                <motion.div
                  key={order.order_id}
                  className="glass-card overflow-hidden cursor-pointer group"
                  whileHover={{ scale: 1.003, boxShadow: '0 4px 24px rgba(0,0,0,0.25)' }}
                  transition={{ duration: 0.15 }}
                  onClick={() => setSelectedOrder(order)}
                >
                  <div className="p-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div
                        className="p-3 rounded-xl flex-shrink-0"
                        style={{ background: 'rgba(217,119,6,0.14)', color: 'var(--accent)' }}
                      >
                        <Package className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg group-hover:text-[#f59e0b] transition-colors">
                          {order.restaurant_name}
                        </h3>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          {new Date(order.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 flex-shrink-0">
                      <div className="text-right hidden sm:block">
                        <p className="font-bold text-lg">₹{Number(order.total_amount).toFixed(2)}</p>
                        <p className="text-sm font-semibold" style={{ color: statusColor }}>
                          {order.status}
                        </p>
                      </div>
                      <ChevronDown
                        className="w-5 h-5 -rotate-90 transition-transform group-hover:translate-x-0.5"
                        style={{ color: 'var(--text-muted)' }}
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </section>
      )}

      {/* ─── Addresses ─── */}
      {activeTab === 'Addresses' && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 glass-card p-6 space-y-4">
            <h2 className="text-xl font-bold">Saved Addresses</h2>
            {addresses.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No saved addresses yet.</p>
            ) : addresses.map(addr => (
              <div key={addr.address_id} className="flex items-start gap-3 p-3 rounded-xl border" style={{ borderColor: 'var(--border-color)' }}>
                <div className="mt-0.5" style={{ color: 'var(--accent)' }}>
                  {addr.label === 'Home' ? <Home className="w-4 h-4" /> : addr.label === 'Work' ? <Briefcase className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{addr.label}</span>
                    {addr.is_default && (
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(217,119,6,0.18)', color: 'var(--accent)' }}>Default</span>
                    )}
                  </div>
                  <p className="text-sm truncate" style={{ color: 'var(--text-muted)' }}>{addr.address_line}</p>
                </div>
                <div className="flex gap-2">
                  {!addr.is_default && (
                    <button onClick={() => defaultMutation.mutate(addr.address_id)} className="text-xs" style={{ color: 'var(--accent)' }}>Set default</button>
                  )}
                  <button onClick={() => deleteMutation.mutate(addr.address_id)}>
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="glass-card p-6 space-y-4">
            <h3 className="font-bold flex items-center gap-2"><Plus className="w-4 h-4" /> Add Address</h3>
            <select value={newAddress.label} onChange={e => setNewAddress(v => ({ ...v, label: e.target.value }))} className="theme-input rounded-xl p-3 text-sm w-full">
              <option>Home</option><option>Work</option><option>Other</option>
            </select>
            <textarea value={newAddress.address_line} onChange={e => setNewAddress(v => ({ ...v, address_line: e.target.value }))} placeholder="Flat, street, area, city..." rows={4} className="theme-input rounded-xl p-3 text-sm w-full resize-none" />
            <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={newAddress.is_default} onChange={e => setNewAddress(v => ({ ...v, is_default: e.target.checked }))} />
              Make default
            </label>
            <button onClick={submitAddress} disabled={saveMutation.isPending || addresses.length >= 5} className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
              {addresses.length >= 5 ? 'Limit reached' : 'Save address'}
            </button>
          </div>
        </section>
      )}

      {/* ─── Favourites ─── */}
      {activeTab === 'Favourites' && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <h2 className="text-2xl font-bold">Favourites</h2>
          </div>
          {favourites.length === 0 ? (
            <div className="glass-card py-12 text-center" style={{ color: 'var(--text-secondary)' }}>Heart restaurants you love and they will show up here.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {favourites.map(restaurant => <RestaurantCard key={restaurant.restaurant_id} restaurant={restaurant} />)}
            </div>
          )}
        </section>
      )}

      {/* ─── Order detail drawer ─── */}
      <AnimatePresence>
        {selectedOrder && (
          <OrderDetailDrawer
            order={selectedOrder}
            onClose={() => setSelectedOrder(null)}
            onReorder={id => { handleReorder(id); setSelectedOrder(null); }}
            onTrack={id => { navigate(`/track/${id}`); setSelectedOrder(null); }}
            onReview={order => { setReviewingOrder(order); setSelectedOrder(null); }}
            onDownload={downloadInvoice}
          />
        )}
      </AnimatePresence>

      {/* ─── Review modal ─── */}
      <AnimatePresence>
        {reviewingOrder && (
          <ReviewModal
            restaurantId={reviewingOrder.restaurant_id}
            restaurantName={reviewingOrder.restaurant_name}
            onClose={() => setReviewingOrder(null)}
            onSubmitted={() => queryClient.invalidateQueries({ queryKey: ['orderHistory'] })}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
