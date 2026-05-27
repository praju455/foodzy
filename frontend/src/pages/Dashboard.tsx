import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { adminApi } from '../api/axiosInstance';
import { useAdminStore } from '../store/adminStore';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { TrendingUp, Users, ShoppingBag, Bike, LayoutDashboard, ClipboardList, RefreshCw, LogOut, Store, Star, BadgePercent, MessageSquare, ReceiptText } from 'lucide-react';
import { getDashboardStats } from '../api/admin.api';

const COLORS = ['#d97706', '#f59e0b', '#fb923c', '#FF8042', '#8884d8', '#fbbf24'];

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'orders', label: 'All Orders', icon: ClipboardList },
  { id: 'restaurants', label: 'Restaurants', icon: Store },
  { id: 'agents', label: 'Agents', icon: Bike },
  { id: 'refunds', label: 'Refunds', icon: ReceiptText },
  { id: 'coupons', label: 'Coupons', icon: BadgePercent },
  { id: 'chatbot', label: 'Chatbot', icon: MessageSquare },
];

/* ─── KPI Card ─── */
function KPICard({ title, value, icon: Icon, color }: any) {
  return (
    <div className="glass-card p-6 flex items-center justify-between">
      <div>
        <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{title}</p>
        <p className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{value}</p>
      </div>
      <div className={`p-4 rounded-xl bg-white/5 ${color}`}>
        <Icon className="w-8 h-8" />
      </div>
    </div>
  );
}

/* ─── Status Badge ─── */
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    'Delivered': 'bg-amber-500/20 text-amber-400',
    'Cancelled': 'bg-red-500/20 text-red-400',
    'Out for Delivery': 'bg-blue-500/20 text-blue-400',
    'Placed': 'bg-yellow-500/20 text-yellow-400',
    'Preparing': 'bg-orange-500/20 text-orange-400',
    'Confirmed': 'bg-purple-500/20 text-purple-400',
  };
  return (
    <span className={`px-2 py-1 rounded-md text-xs font-bold ${styles[status] || 'bg-white/10 text-white'}`}>
      {status}
    </span>
  );
}

/* ─── Overview Tab ─── */
function OverviewTab() {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: getDashboardStats,
    refetchInterval: 30000,
    staleTime: 15000,
  });

  if (isLoading) return <div className="text-center py-20 animate-pulse" style={{ color: 'var(--text-secondary)' }}>Loading dashboard...</div>;
  if (!data) return <div className="text-center py-20 text-red-500">Failed to load stats.</div>;

  const { kpi, revenueData, orderStatusData, topItems } = data;

  return (
    <div className="space-y-8">
      {/* Refresh indicator */}
      <div className="flex justify-end">
        <button onClick={() => refetch()}
          className="flex items-center space-x-2 text-sm px-4 py-2 rounded-full glass-card hover:text-[#d97706] transition-colors"
          style={{ color: 'var(--text-secondary)' }}>
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-[#d97706]' : ''}`} />
          <span>{isFetching ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard title="Revenue Today" value={`₹${kpi.revenueToday.toFixed(2)}`} icon={TrendingUp} color="text-amber-500" />
        <KPICard title="Orders Today" value={kpi.totalOrdersToday} icon={ShoppingBag} color="text-blue-500" />
        <KPICard title="Active Deliveries" value={kpi.activeDeliveries} icon={Bike} color="text-orange-600" />
        <KPICard title="Total Users" value={kpi.totalUsers} icon={Users} color="text-purple-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <h2 className="text-xl font-bold mb-6">Revenue (Last 7 Days)</h2>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="date" stroke="var(--chart-axis)" />
                <YAxis stroke="var(--chart-axis)" tickFormatter={(v) => `₹${v}`} />
                <RechartsTooltip
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  contentStyle={{ backgroundColor: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: '8px', color: 'var(--text-primary)' }}
                />
                <Bar dataKey="revenue" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Status Pie */}
        <div className="glass-card p-6 flex flex-col">
          <h2 className="text-xl font-bold mb-6">Orders by Status (Today)</h2>
          {orderStatusData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>
              No orders today yet
            </div>
          ) : (
            <>
              <div className="flex-1 min-h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                  <PieChart>
                    <Pie data={orderStatusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                      {orderStatusData.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ backgroundColor: 'var(--tooltip-bg)', border: '1px solid var(--tooltip-border)', borderRadius: '8px', color: 'var(--text-primary)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-4">
                {orderStatusData.map((entry: any, index: number) => (
                  <div key={entry.name} className="flex items-center space-x-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span style={{ color: 'var(--text-secondary)' }}>{entry.name} ({entry.value})</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Orders */}
        <div className="glass-card p-6">
          <h2 className="text-xl font-bold mb-6">Recent Orders</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead style={{ color: 'var(--text-muted)' }} className="bg-white/5">
                <tr>
                  <th className="px-4 py-3 rounded-l-lg">Order ID</th>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3 rounded-r-lg">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {kpi.recentOrders.map((order: any) => (
                  <tr key={order.order_id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 font-medium">#{order.order_id}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>{order.restaurant_name}</td>
                    <td className="px-4 py-3">₹{Number(order.total_amount).toFixed(2)}</td>
                    <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Popular Items */}
        <div className="glass-card p-6">
          <h2 className="text-xl font-bold mb-6">Popular Items</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead style={{ color: 'var(--text-muted)' }} className="bg-white/5">
                <tr>
                  <th className="px-4 py-3 rounded-l-lg">Item</th>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3 text-right rounded-r-lg">Sold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {topItems.map((item: any, idx: number) => (
                  <tr key={item.item_id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 flex items-center space-x-3">
                      <span className="font-bold text-xs w-4" style={{ color: 'var(--text-muted)' }}>{idx + 1}</span>
                      <span className="font-medium">{item.item_name}</span>
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>{item.restaurant_name}</td>
                    <td className="px-4 py-3 text-right font-bold text-[#d97706]">{item.total_sold}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Users Tab ─── */
function UsersTab() {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: async () => {
      const res = await adminApi.get('/stats/users');
      return res.data.data;
    },
    refetchInterval: 20000,
  });

  if (isLoading) return <div className="text-center py-20 animate-pulse" style={{ color: 'var(--text-secondary)' }}>Loading users...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Registered Users</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {data?.length || 0} total users — updates automatically every 20s
          </p>
        </div>
        <button onClick={() => refetch()}
          className="flex items-center space-x-2 text-sm px-4 py-2 rounded-full glass-card hover:text-[#d97706] transition-colors"
          style={{ color: 'var(--text-secondary)' }}>
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-[#d97706]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead style={{ color: 'var(--text-muted)' }} className="bg-white/5 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-4">ID</th>
                <th className="px-5 py-4">Name</th>
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Phone</th>
                <th className="px-5 py-4">Address</th>
                <th className="px-5 py-4">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data?.map((user: any) => (
                <tr key={user.user_id} className="hover:bg-white/5 transition-colors">
                  <td className="px-5 py-4 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>#{user.user_id}</td>
                  <td className="px-5 py-4 font-semibold">{user.name}</td>
                  <td className="px-5 py-4" style={{ color: 'var(--text-secondary)' }}>{user.email}</td>
                  <td className="px-5 py-4" style={{ color: 'var(--text-secondary)' }}>{user.phone || '—'}</td>
                  <td className="px-5 py-4 max-w-[200px] truncate" style={{ color: 'var(--text-secondary)' }}>{user.address || '—'}</td>
                  <td className="px-5 py-4 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {new Date(user.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── All Orders Tab ─── */
function AllOrdersTab() {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['adminAllOrders'],
    queryFn: async () => {
      const res = await adminApi.get('/stats/orders');
      return res.data.data;
    },
    refetchInterval: 20000,
  });

  if (isLoading) return <div className="text-center py-20 animate-pulse" style={{ color: 'var(--text-secondary)' }}>Loading orders...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">All Orders</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {data?.length || 0} orders — live data from database
          </p>
        </div>
        <button onClick={() => refetch()}
          className="flex items-center space-x-2 text-sm px-4 py-2 rounded-full glass-card hover:text-[#d97706] transition-colors"
          style={{ color: 'var(--text-secondary)' }}>
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-[#d97706]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead style={{ color: 'var(--text-muted)' }} className="bg-white/5 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-4">Order ID</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Restaurant</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Payment</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data?.map((order: any) => (
                <tr key={order.order_id} className="hover:bg-white/5 transition-colors">
                  <td className="px-5 py-4 font-mono text-xs font-bold">#{order.order_id}</td>
                  <td className="px-5 py-4">
                    <div className="font-medium">{order.user_name}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{order.user_email}</div>
                  </td>
                  <td className="px-5 py-4" style={{ color: 'var(--text-secondary)' }}>{order.restaurant_name}</td>
                  <td className="px-5 py-4 font-bold text-[#d97706]">₹{Number(order.total_amount).toFixed(0)}</td>
                  <td className="px-5 py-4">
                    <span className="text-xs px-2 py-1 rounded bg-white/10">{order.payment_method || 'Cash'}</span>
                  </td>
                  <td className="px-5 py-4"><StatusBadge status={order.status} /></td>
                  <td className="px-5 py-4 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {new Date(order.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Restaurants Tab ─── */
function RestaurantsTab() {
  const [selectedRestaurant, setSelectedRestaurant] = useState<any | null>(null);
  const [newItem, setNewItem] = useState({
    name: '',
    price: '',
    category: 'Recommended',
    description: '',
    is_veg: true,
  });
  const { data = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['adminRestaurants'],
    queryFn: async () => {
      const res = await adminApi.get('/admin/restaurants');
      return res.data.data;
    },
    refetchInterval: 20000,
  });
  const { data: menuItems = [], refetch: refetchMenu } = useQuery({
    queryKey: ['adminRestaurantMenu', selectedRestaurant?.restaurant_id],
    queryFn: async () => {
      const res = await adminApi.get(`/admin/restaurants/${selectedRestaurant.restaurant_id}/menu`);
      return res.data.data;
    },
    enabled: Boolean(selectedRestaurant?.restaurant_id),
  });

  const toggleMutation = useMutation({
    mutationFn: (id: number) => adminApi.patch(`/admin/restaurants/${id}/toggle`),
    onSuccess: () => refetch(),
  });
  const toggleMenuMutation = useMutation({
    mutationFn: (id: number) => adminApi.patch(`/admin/menu-items/${id}/toggle`),
    onSuccess: () => refetchMenu(),
  });
  const updateMenuMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, any> }) => adminApi.patch(`/admin/menu-items/${id}`, data),
    onSuccess: () => refetchMenu(),
  });
  const createMenuMutation = useMutation({
    mutationFn: () => adminApi.post(`/admin/restaurants/${selectedRestaurant.restaurant_id}/menu`, {
      ...newItem,
      price: Number(newItem.price),
    }),
    onSuccess: () => {
      setNewItem({ name: '', price: '', category: 'Recommended', description: '', is_veg: true });
      refetchMenu();
    },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, delivery_time_mins }: { id: number; delivery_time_mins: number }) =>
      adminApi.patch(`/admin/restaurants/${id}`, { delivery_time_mins }),
    onSuccess: () => refetch(),
  });

  if (isLoading) return <div className="text-center py-20 animate-pulse" style={{ color: 'var(--text-secondary)' }}>Loading restaurants...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Restaurants</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{data.length} restaurants with live controls</p>
        </div>
        <button onClick={() => refetch()} className="flex items-center space-x-2 text-sm px-4 py-2 rounded-full glass-card" style={{ color: 'var(--text-secondary)' }}>
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead style={{ color: 'var(--text-muted)' }} className="bg-white/5 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-4">Restaurant</th>
                <th className="px-5 py-4">Cuisine</th>
                <th className="px-5 py-4">Rating</th>
                <th className="px-5 py-4">Open</th>
                <th className="px-5 py-4">Delivery</th>
                <th className="px-5 py-4">Orders</th>
                <th className="px-5 py-4">Revenue</th>
                <th className="px-5 py-4">Menu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.map((restaurant: any) => (
                <tr key={restaurant.restaurant_id} className="hover:bg-white/5 transition-colors">
                  <td className="px-5 py-4 font-semibold">{restaurant.name}</td>
                  <td className="px-5 py-4" style={{ color: 'var(--text-secondary)' }}>{restaurant.cuisine_type}</td>
                  <td className="px-5 py-4">{Number(restaurant.rating).toFixed(1)}</td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => toggleMutation.mutate(restaurant.restaurant_id)}
                      className="px-3 py-1 rounded-full text-xs font-bold"
                      style={{
                        background: restaurant.is_open ? 'rgba(34,197,94,0.18)' : 'rgba(248,113,113,0.18)',
                        color: restaurant.is_open ? '#4ade80' : '#f87171',
                      }}
                    >
                      {restaurant.is_open ? 'Open' : 'Closed'}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <input
                      type="number"
                      min={5}
                      defaultValue={restaurant.delivery_time_mins}
                      onBlur={event => updateMutation.mutate({ id: restaurant.restaurant_id, delivery_time_mins: Number(event.target.value) })}
                      className="theme-input w-20 rounded-lg px-2 py-1"
                    />
                    <span className="ml-2" style={{ color: 'var(--text-muted)' }}>mins</span>
                  </td>
                  <td className="px-5 py-4">{restaurant.total_orders}</td>
                  <td className="px-5 py-4 font-bold" style={{ color: 'var(--accent)' }}>₹{Number(restaurant.total_revenue).toFixed(0)}</td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => setSelectedRestaurant(restaurant)}
                      className="px-3 py-1 rounded-lg text-xs font-bold"
                      style={{ background: 'rgba(217,119,6,0.14)', color: 'var(--accent)' }}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRestaurant && (
        <div className="glass-card p-6 mt-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold">{selectedRestaurant.name} Menu</h3>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Edit fields inline or add a new item.</p>
            </div>
            <button onClick={() => setSelectedRestaurant(null)} className="text-sm" style={{ color: 'var(--text-muted)' }}>Close</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input value={newItem.name} onChange={event => setNewItem(item => ({ ...item, name: event.target.value }))} placeholder="Item name" className="theme-input rounded-lg px-3 py-2 text-sm" />
            <input value={newItem.price} onChange={event => setNewItem(item => ({ ...item, price: event.target.value }))} placeholder="Price" type="number" className="theme-input rounded-lg px-3 py-2 text-sm" />
            <input value={newItem.category} onChange={event => setNewItem(item => ({ ...item, category: event.target.value }))} placeholder="Category" className="theme-input rounded-lg px-3 py-2 text-sm" />
            <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <input checked={newItem.is_veg} onChange={event => setNewItem(item => ({ ...item, is_veg: event.target.checked }))} type="checkbox" />
              Veg
            </label>
            <button
              onClick={() => createMenuMutation.mutate()}
              disabled={!newItem.name || !newItem.price || createMenuMutation.isPending}
              className="rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              style={{ background: 'var(--accent)' }}
            >
              Add item
            </button>
          </div>
          <input value={newItem.description} onChange={event => setNewItem(item => ({ ...item, description: event.target.value }))} placeholder="Description" className="theme-input rounded-lg px-3 py-2 text-sm w-full" />

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead style={{ color: 'var(--text-muted)' }} className="bg-white/5">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Veg</th>
                  <th className="px-4 py-3">Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {menuItems.map((item: any) => (
                  <tr key={item.item_id}>
                    <td className="px-4 py-3">
                      <input defaultValue={item.name} onBlur={event => updateMenuMutation.mutate({ id: item.item_id, data: { name: event.target.value } })} className="theme-input rounded-lg px-2 py-1 min-w-44" />
                    </td>
                    <td className="px-4 py-3">
                      <input defaultValue={item.category} onBlur={event => updateMenuMutation.mutate({ id: item.item_id, data: { category: event.target.value } })} className="theme-input rounded-lg px-2 py-1 w-36" />
                    </td>
                    <td className="px-4 py-3">
                      <input type="number" defaultValue={item.price} onBlur={event => updateMenuMutation.mutate({ id: item.item_id, data: { price: Number(event.target.value) } })} className="theme-input rounded-lg px-2 py-1 w-24" />
                    </td>
                    <td className="px-4 py-3">
                      <input type="checkbox" defaultChecked={item.is_veg} onChange={event => updateMenuMutation.mutate({ id: item.item_id, data: { is_veg: event.target.checked } })} />
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleMenuMutation.mutate(item.item_id)} className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: item.is_available ? 'rgba(34,197,94,0.18)' : 'rgba(248,113,113,0.18)', color: item.is_available ? '#4ade80' : '#f87171' }}>
                        {item.is_available ? 'Available' : 'Hidden'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Agents Tab ─── */
function AgentsTab() {
  const { data = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['adminAgents'],
    queryFn: async () => {
      const res = await adminApi.get('/admin/agents');
      return res.data.data;
    },
    refetchInterval: 20000,
  });
  const toggleMutation = useMutation({
    mutationFn: (id: number) => adminApi.patch(`/admin/agents/${id}/toggle`),
    onSuccess: () => refetch(),
  });

  if (isLoading) return <div className="text-center py-20 animate-pulse" style={{ color: 'var(--text-secondary)' }}>Loading agents...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Delivery Agents</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{data.length} partners and current assignments</p>
        </div>
        <button onClick={() => refetch()} className="flex items-center space-x-2 text-sm px-4 py-2 rounded-full glass-card" style={{ color: 'var(--text-secondary)' }}>
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {data.map((agent: any) => (
          <div key={agent.agent_id} className="glass-card p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-lg">{agent.name}</h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{agent.vehicle}</p>
              </div>
              <button
                onClick={() => toggleMutation.mutate(agent.agent_id)}
                className="px-3 py-1 rounded-full text-xs font-bold"
                style={{
                  background: agent.is_available ? 'rgba(34,197,94,0.18)' : 'rgba(248,113,113,0.18)',
                  color: agent.is_available ? '#4ade80' : '#f87171',
                }}
              >
                {agent.is_available ? 'Available' : 'Busy'}
              </button>
            </div>
            <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              <span>{Number(agent.rating).toFixed(1)}</span>
              <span>-</span>
              <span>{agent.total_deliveries} deliveries</span>
            </div>
            {agent.current_order_id ? (
              <div className="rounded-xl p-3 text-sm" style={{ background: 'rgba(217,119,6,0.12)', color: 'var(--accent)' }}>
                Currently delivering order #{agent.current_order_id} from {agent.current_restaurant}
              </div>
            ) : (
              <div className="rounded-xl p-3 text-sm" style={{ background: 'var(--bg-input)', color: 'var(--text-muted)' }}>
                No active assignment
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function RefundsTab() {
  const { data = [], refetch, isLoading } = useQuery({
    queryKey: ['adminRefunds'],
    queryFn: async () => (await adminApi.get('/admin/refunds')).data.data,
    refetchInterval: 20000,
  });
  const resolveMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => adminApi.patch(`/admin/refunds/${id}`, { status, credit_wallet: status === 'Approved' }),
    onSuccess: () => refetch(),
  });
  if (isLoading) return <div className="text-center py-20 animate-pulse">Loading refunds...</div>;
  return (
    <div className="glass-card overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="bg-white/5" style={{ color: 'var(--text-muted)' }}>
          <tr><th className="p-4">Order</th><th className="p-4">Customer</th><th className="p-4">Reason</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Action</th></tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {data.map((refund: any) => (
            <tr key={refund.refund_id}>
              <td className="p-4">#{refund.order_id}</td>
              <td className="p-4">{refund.user_name}</td>
              <td className="p-4 max-w-xs truncate">{refund.reason}</td>
              <td className="p-4">₹{Number(refund.amount).toFixed(0)}</td>
              <td className="p-4">{refund.status}</td>
              <td className="p-4 flex gap-2">
                <button onClick={() => resolveMutation.mutate({ id: refund.refund_id, status: 'Approved' })} className="text-green-400 text-xs">Approve</button>
                <button onClick={() => resolveMutation.mutate({ id: refund.refund_id, status: 'Rejected' })} className="text-red-400 text-xs">Reject</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CouponsTab() {
  const [form, setForm] = useState({ code: '', discount_value: '10', min_order_amount: '199', max_discount: '100' });
  const { data = [], refetch } = useQuery({
    queryKey: ['adminCoupons'],
    queryFn: async () => (await adminApi.get('/admin/coupons')).data.data,
  });
  const createMutation = useMutation({
    mutationFn: () => adminApi.post('/admin/coupons', { ...form, discount_value: Number(form.discount_value), min_order_amount: Number(form.min_order_amount), max_discount: Number(form.max_discount) }),
    onSuccess: () => { setForm({ code: '', discount_value: '10', min_order_amount: '199', max_discount: '100' }); refetch(); },
  });
  const toggleMutation = useMutation({ mutationFn: (id: number) => adminApi.patch(`/admin/coupons/${id}/toggle`), onSuccess: () => refetch() });
  return (
    <div className="space-y-5">
      <div className="glass-card p-5 grid grid-cols-1 md:grid-cols-5 gap-3">
        <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="CODE" className="theme-input rounded-lg p-2" />
        <input value={form.discount_value} onChange={e => setForm(f => ({ ...f, discount_value: e.target.value }))} type="number" placeholder="Discount %" className="theme-input rounded-lg p-2" />
        <input value={form.min_order_amount} onChange={e => setForm(f => ({ ...f, min_order_amount: e.target.value }))} type="number" placeholder="Min order" className="theme-input rounded-lg p-2" />
        <input value={form.max_discount} onChange={e => setForm(f => ({ ...f, max_discount: e.target.value }))} type="number" placeholder="Max discount" className="theme-input rounded-lg p-2" />
        <button onClick={() => createMutation.mutate()} className="text-white rounded-lg font-bold" style={{ background: 'var(--accent)' }}>Create</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {data.map((coupon: any) => (
          <div key={coupon.coupon_id} className="glass-card p-5">
            <div className="flex justify-between"><h3 className="font-bold">{coupon.code}</h3><button onClick={() => toggleMutation.mutate(coupon.coupon_id)} className="text-xs" style={{ color: 'var(--accent)' }}>{coupon.is_active ? 'Expire' : 'Activate'}</button></div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{coupon.description || `${coupon.discount_value}% off up to ₹${coupon.max_discount}`}</p>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>{coupon.actual_uses} uses · ₹{Number(coupon.total_discount).toFixed(0)} discount</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChatbotTab() {
  const { data } = useQuery({
    queryKey: ['adminChatbot'],
    queryFn: async () => (await adminApi.get('/admin/chatbot')).data.data,
    refetchInterval: 20000,
  });
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="glass-card p-5">
        <h2 className="text-xl font-bold mb-4">Bot conversations</h2>
        <div className="space-y-3">
          {data?.conversations?.map((row: any) => (
            <div key={row.user_id} className="p-3 rounded-xl" style={{ background: 'var(--bg-input)' }}>
              <p className="font-semibold">{row.user_name}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{row.message_count} messages · {row.escalations} escalations</p>
            </div>
          ))}
        </div>
      </div>
      <div className="glass-card p-5">
        <h2 className="text-xl font-bold mb-4">Escalated tickets</h2>
        <div className="space-y-3">
          {data?.tickets?.map((ticket: any) => (
            <div key={ticket.ticket_id} className="p-3 rounded-xl" style={{ background: 'var(--bg-input)' }}>
              <p className="font-semibold">#{ticket.ticket_id} · {ticket.urgency}</p>
              <p className="text-sm truncate" style={{ color: 'var(--text-secondary)' }}>{ticket.summary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Main Dashboard ─── */
export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const { admin, logoutAdmin } = useAdminStore();
  const navigate = useNavigate();

  const handleLogout = () => { logoutAdmin(); navigate('/admin/login'); };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Logged in as <span className="text-[#d97706] font-semibold">{admin?.name}</span> · Live data, auto-refreshes every 30s
          </p>
        </div>
        <button onClick={handleLogout}
          className="flex items-center space-x-2 px-4 py-2 rounded-full glass-card text-sm font-medium hover:text-red-400 transition-colors"
          style={{ color: 'var(--text-secondary)' }}>
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center space-x-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-[#d97706] text-[#d97706]'
                : 'border-transparent hover:text-[#d97706]'
            }`}
            style={{ color: activeTab === tab.id ? '#d97706' : 'var(--text-secondary)' }}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && <OverviewTab />}
      {activeTab === 'users'    && <UsersTab />}
      {activeTab === 'orders'   && <AllOrdersTab />}
      {activeTab === 'restaurants' && <RestaurantsTab />}
      {activeTab === 'agents' && <AgentsTab />}
      {activeTab === 'refunds' && <RefundsTab />}
      {activeTab === 'coupons' && <CouponsTab />}
      {activeTab === 'chatbot' && <ChatbotTab />}
    </div>
  );
}
