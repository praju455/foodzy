import { useNavigate } from 'react-router-dom';
import { Star, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

// Premium restaurant fallback images by cuisine type
const CUISINE_IMAGES: Record<string, string> = {
  'fast food': 'https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&w=600&h=400&fit=crop',
  'italian': 'https://images.pexels.com/photos/2147491/pexels-photo-2147491.jpeg?auto=compress&w=600&h=400&fit=crop',
  'indian': 'https://images.pexels.com/photos/7625056/pexels-photo-7625056.jpeg?auto=compress&w=600&h=400&fit=crop',
  'continental': 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&w=600&h=400&fit=crop',
  'cafe': 'https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg?auto=compress&w=600&h=400&fit=crop',
  'desserts': 'https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg?auto=compress&w=600&h=400&fit=crop',
  'chinese': 'https://images.pexels.com/photos/955137/pexels-photo-955137.jpeg?auto=compress&w=600&h=400&fit=crop',
  'bbq': 'https://images.pexels.com/photos/410648/pexels-photo-410648.jpeg?auto=compress&w=600&h=400&fit=crop',
  'healthy': 'https://images.pexels.com/photos/461198/pexels-photo-461198.jpeg?auto=compress&w=600&h=400&fit=crop',
};

const DEFAULT_IMG = 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&w=600&h=400&fit=crop';

function getFallbackImage(cuisineType: string): string {
  return CUISINE_IMAGES[cuisineType?.toLowerCase()] || DEFAULT_IMG;
}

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
            src={restaurant.image_url || getFallbackImage(restaurant.cuisine_type)}
            alt={restaurant.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            onError={(e) => {
              (e.target as HTMLImageElement).src = getFallbackImage(restaurant.cuisine_type);
            }}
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
