import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Bike, CheckCircle2, ChefHat, Clock, MapPin, Phone, Star } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useOrderTracking } from '../hooks/useOrders';
import { getOrderLocation } from '../api/order.api';

const STATUSES = [
  { id: 'Placed', icon: Clock, label: 'Order Placed' },
  { id: 'Confirmed', icon: CheckCircle2, label: 'Confirmed' },
  { id: 'Preparing', icon: ChefHat, label: 'Preparing' },
  { id: 'Out for Delivery', icon: Bike, label: 'Out for Delivery' },
  { id: 'Delivered', icon: MapPin, label: 'Delivered' },
];

export default function OrderTracking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const orderId = Number(id);
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const agentMarker = useRef<L.Marker | null>(null);

  const { data: tracking, isLoading } = useOrderTracking(orderId);
  const isLive = tracking?.order?.status === 'Out for Delivery';

  const { data: location } = useQuery({
    queryKey: ['orderLocation', orderId],
    queryFn: () => getOrderLocation(orderId),
    refetchInterval: 10000,
    enabled: Boolean(orderId && isLive),
  });

  useEffect(() => {
    if (!mapRef.current || leafletMap.current || !isLive) return;

    leafletMap.current = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: true,
    }).setView([12.9716, 77.5946], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: 'OpenStreetMap contributors',
    }).addTo(leafletMap.current);
    L.control.zoom({ position: 'bottomright' }).addTo(leafletMap.current);
  }, [isLive]);

  useEffect(() => {
    if (!leafletMap.current || !location?.agent_lat || !location?.agent_lng) return;

    const lat = parseFloat(location.agent_lat);
    const lng = parseFloat(location.agent_lng);
    const bikeIcon = L.divIcon({
      html: '<div class="w-9 h-9 rounded-full bg-[var(--accent)] text-white flex items-center justify-center border-[3px] border-white shadow-lg text-lg">B</div>',
      className: '',
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });

    if (agentMarker.current) {
      agentMarker.current.setLatLng([lat, lng]);
    } else {
      agentMarker.current = L.marker([lat, lng], { icon: bikeIcon })
        .addTo(leafletMap.current)
        .bindPopup(`${location.agent_name || 'Delivery partner'}${location.vehicle ? ` - ${location.vehicle}` : ''}`);
    }

    leafletMap.current.setView([lat, lng], 15);
  }, [location]);

  if (isLoading) return <div className="text-center py-20 text-xl animate-pulse">Loading tracking details...</div>;
  if (!tracking?.order) return <div className="text-center py-20 text-xl">Order not found</div>;

  const { order, delivery } = tracking;
  const currentIdx = Math.max(0, STATUSES.findIndex(s => s.id === order.status));

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
          {order.status === 'Delivered' ? 'Order Delivered' : 'Tracking Your Order'}
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Order #{order.order_id} from <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{order.restaurant_name}</span>
        </p>
      </div>

      {isLive && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card overflow-hidden rounded-2xl"
        >
          <div className="flex items-center gap-2 p-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>Live tracking</span>
            <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>Updates every 10s</span>
          </div>
          <div ref={mapRef} className="h-[320px] w-full" />
          {(location?.agent_name || delivery?.agent_name) && (
            <div className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {location?.agent_name || delivery?.agent_name}
                </p>
                <div className="flex items-center gap-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                  <span>{Number(location?.agent_rating || delivery?.rating || 0).toFixed(1)}</span>
                  <span>-</span>
                  <span>{location?.vehicle || delivery?.vehicle}</span>
                </div>
              </div>
              <a
                href={`tel:${location?.agent_phone || delivery?.agent_phone}`}
                className="flex items-center gap-2 text-white px-4 py-2 rounded-full text-sm font-medium"
                style={{ background: 'var(--accent)' }}
              >
                <Phone className="w-4 h-4" />
                Call
              </a>
            </div>
          )}
        </motion.div>
      )}

      <div className="glass-card p-8 rounded-2xl">
        <div className="relative">
          <div className="absolute top-6 left-0 right-0 h-1 rounded-full" style={{ background: 'var(--border-color)' }} />
          <motion.div
            className="absolute top-6 left-0 h-1 rounded-full"
            style={{ background: 'var(--accent)' }}
            animate={{ width: `${(currentIdx / (STATUSES.length - 1)) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
          <div className="relative flex justify-between">
            {STATUSES.map((s, i) => {
              const Icon = s.icon;
              const done = i <= currentIdx;
              const current = i === currentIdx;
              return (
                <div key={s.id} className="flex flex-col items-center gap-2">
                  <motion.div
                    animate={{ scale: current ? 1.2 : 1 }}
                    className="w-12 h-12 rounded-full flex items-center justify-center z-10 border-4 transition-colors"
                    style={{
                      background: done ? 'var(--accent)' : 'var(--bg-input)',
                      color: done ? '#fff' : 'var(--text-muted)',
                      borderColor: 'var(--bg-primary)',
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </motion.div>
                  <span
                    className="text-xs text-center hidden sm:block"
                    style={{ color: done ? 'var(--text-primary)' : 'var(--text-muted)' }}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {!isLive && delivery && (
        <div className="glass-card p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bike style={{ color: 'var(--accent)' }} />
            <div>
              <p className="font-semibold">{delivery.agent_name}</p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{delivery.vehicle} - Rating {Number(delivery.rating).toFixed(1)}</p>
            </div>
          </div>
          <a href={`tel:${delivery.agent_phone}`} className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: 'rgba(217,119,6,0.18)', color: 'var(--accent)' }}>
            <Phone className="w-5 h-5" />
          </a>
        </div>
      )}

      <div className="text-center">
        <button
          onClick={() => navigate('/profile')}
          className="text-sm underline"
          style={{ color: 'var(--text-muted)' }}
        >
          View all orders
        </button>
      </div>
    </div>
  );
}
