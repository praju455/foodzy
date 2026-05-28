import { useNavigate } from 'react-router-dom';
import { Star, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RestaurantCard({ restaurant }: { restaurant: any }) {
  const navigate = useNavigate();

  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      onClick={() => navigate(`/restaurant/${restaurant.restaurant_id}`)}
      className="cursor-pointer group"
    >
      <div
        className="rounded-2xl overflow-hidden border transition-all duration-300 h-full"
        style={{
          background: 'var(--card-bg)',
          borderColor: 'var(--border-color)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        }}
      >
        {/* Image */}
        <div className="relative h-48 overflow-hidden">
          <img
            src={restaurant.image_url}
            alt={restaurant.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />

          {/* Dark gradient at bottom */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Closed overlay */}
          {!restaurant.is_open && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
              <span className="text-white font-bold text-lg border-2 border-white px-4 py-1 rounded-full tracking-wide">
                CLOSED
              </span>
            </div>
          )}

          {/* Rating badge */}
          <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10">
            <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
            <span className="font-bold text-sm text-white">{Number(restaurant.rating).toFixed(1)}</span>
          </div>

          {/* Cuisine badge */}
          <div className="absolute bottom-3 left-3">
            <span className="text-xs font-semibold text-white bg-amber-600/80 backdrop-blur-sm px-2.5 py-1 rounded-full">
              {restaurant.cuisine_type}
            </span>
          </div>
        </div>

        {/* Info */}
        <div className="p-4">
          <h3
            className="text-lg font-bold mb-1 group-hover:text-amber-600 transition-colors truncate"
            style={{ color: 'var(--text-primary)' }}
          >
            {restaurant.name}
          </h3>

          <p className="text-sm mb-3 truncate" style={{ color: 'var(--text-secondary)' }}>
            {restaurant.city}
          </p>

          <div className="flex items-center justify-between">
            <div
              className="flex items-center gap-1.5 text-sm px-2.5 py-1 rounded-lg"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
            >
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-medium">{restaurant.delivery_time_mins} mins</span>
            </div>

            <span
              className="text-xs font-semibold px-2.5 py-1 rounded-lg"
              style={{
                background: restaurant.is_open ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                color: restaurant.is_open ? '#16a34a' : '#dc2626',
              }}
            >
              {restaurant.is_open ? 'Open' : 'Closed'}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
