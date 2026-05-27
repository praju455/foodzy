import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  ChevronDown,
  ChevronUp,
  Heart,
  Home,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Star,
  Trash2,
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
  const [expandedOrder, setExpandedOrder] = useState<number | null>(null);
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
      <div className="glass-card p-8 flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="w-24 h-24 rounded-full flex items-center justify-center text-4xl font-bold border-4 border-white/10 uppercase text-white" style={{ background: 'var(--accent)', boxShadow: '0 0 20px var(--accent-shadow)' }}>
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

      {activeTab === 'Orders' && (
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Order History</h2>
          {orders.length === 0 ? (
            <div className="text-center py-12 glass-card">
              <Package className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-muted)' }} />
              <p className="text-xl" style={{ color: 'var(--text-secondary)' }}>No orders placed yet.</p>
            </div>
          ) : (
            orders.map(order => (
              <div key={order.order_id} className="glass-card overflow-hidden">
                <div
                  onClick={() => setExpandedOrder(expandedOrder === order.order_id ? null : order.order_id)}
                  className="p-6 cursor-pointer flex items-center justify-between hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center space-x-4">
                    <div className="p-3 rounded-xl" style={{ background: 'rgba(217,119,6,0.16)', color: 'var(--accent)' }}>
                      <Package className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{order.restaurant_name}</h3>
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{new Date(order.created_at).toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6">
                    <div className="text-right hidden sm:block">
                      <p className="font-bold text-lg">₹{Number(order.total_amount).toFixed(2)}</p>
                      <p className="text-sm font-medium" style={{ color: order.status === 'Cancelled' ? '#f87171' : 'var(--accent)' }}>{order.status}</p>
                    </div>
                    {expandedOrder === order.order_id ? <ChevronUp /> : <ChevronDown />}
                  </div>
                </div>

                <AnimatePresence>
                  {expandedOrder === order.order_id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t"
                      style={{ borderColor: 'var(--border-color)', background: 'rgba(0,0,0,0.16)' }}
                    >
                      <div className="p-6 flex flex-col sm:flex-row justify-between gap-6">
                        <div className="space-y-3">
                          <p className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                            Payment: <span style={{ color: 'var(--text-primary)' }}>{order.payment_method} ({order.payment_status})</span>
                          </p>
                          <div className="flex flex-wrap gap-3">
                            {order.status === 'Out for Delivery' && (
                              <button onClick={() => navigate(`/track/${order.order_id}`)} className="text-sm font-medium" style={{ color: 'var(--accent)' }}>
                                Track order
                              </button>
                            )}
                            <button onClick={() => handleReorder(order.order_id)} className="flex items-center gap-1.5 text-sm font-medium" style={{ color: 'var(--accent)' }}>
                              <RotateCcw className="w-3.5 h-3.5" />
                              Order again
                            </button>
                            <button onClick={() => downloadInvoice(order)} className="text-sm font-medium" style={{ color: 'var(--accent)' }}>
                              Download invoice
                            </button>
                            {order.status === 'Delivered' && (
                              <button onClick={() => setReviewingOrder(order)} className="flex items-center gap-1.5 text-sm font-medium" style={{ color: 'var(--accent)' }}>
                                <Star className="w-4 h-4" />
                                Rate order
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="text-right sm:hidden">
                          <p className="font-bold text-lg">₹{Number(order.total_amount).toFixed(2)}</p>
                          <p className="text-sm" style={{ color: 'var(--accent)' }}>{order.status}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))
          )}
        </section>
      )}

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
                    {addr.is_default && <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(217,119,6,0.18)', color: 'var(--accent)' }}>Default</span>}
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
            <select
              value={newAddress.label}
              onChange={event => setNewAddress(value => ({ ...value, label: event.target.value }))}
              className="theme-input rounded-xl p-3 text-sm w-full"
            >
              <option>Home</option>
              <option>Work</option>
              <option>Other</option>
            </select>
            <textarea
              value={newAddress.address_line}
              onChange={event => setNewAddress(value => ({ ...value, address_line: event.target.value }))}
              placeholder="Flat, street, area, city..."
              rows={4}
              className="theme-input rounded-xl p-3 text-sm w-full resize-none"
            />
            <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={newAddress.is_default}
                onChange={event => setNewAddress(value => ({ ...value, is_default: event.target.checked }))}
              />
              Make default
            </label>
            <button
              onClick={submitAddress}
              disabled={saveMutation.isPending || addresses.length >= 5}
              className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-50"
              style={{ background: 'var(--accent)' }}
            >
              {addresses.length >= 5 ? 'Limit reached' : 'Save address'}
            </button>
          </div>
        </section>
      )}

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
