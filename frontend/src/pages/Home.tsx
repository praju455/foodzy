import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRestaurants } from '../hooks/useRestaurants';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import RestaurantCard from '../components/RestaurantCard';
import { searchRestaurants } from '../api/restaurant.api';
import { useSearchParams } from 'react-router-dom';
import FoodCategorySlider from '../components/FoodCategorySlider';

const FILTER_CHIPS = [
  { key: 'openNow', label: 'Open now', icon: 'Open' },
  { key: 'highRating', label: 'Rating 4+', icon: '4+' },
  { key: 'fastDelivery', label: 'Under 30 min', icon: '<30' },
  { key: 'vegOnly', label: 'Pure veg', icon: 'Veg' },
] as const;

export default function Home() {
  const [searchParams] = useSearchParams();
  const cuisineParam = searchParams.get('cuisine') || '';
  const { data: restaurants = [], isLoading: loading, error } = useRestaurants();
  const [searchTerm, setSearchTerm] = useState(cuisineParam);
  const [activeCategory, setActiveCategory] = useState(cuisineParam);
  const [filters, setFilters] = useState({
    vegOnly: false,
    highRating: false,
    fastDelivery: false,
    openNow: true,
  });

  const handleCategorySelect = (q: string) => {
    setActiveCategory(q);
    setSearchTerm(q);
  };

  const hasAdvancedQuery = Boolean(searchTerm.trim() || filters.vegOnly);
  const { data: searchResults = [], isFetching: searching } = useQuery({
    queryKey: ['restaurantSearch', searchTerm, filters],
    queryFn: () => searchRestaurants({
      q: searchTerm,
      veg: filters.vegOnly,
      min_rating: filters.highRating ? 4 : undefined,
      max_delivery_time: filters.fastDelivery ? 30 : undefined,
      is_open: filters.openNow,
    }),
    enabled: hasAdvancedQuery,
  });

  const baseRestaurants = hasAdvancedQuery ? searchResults : restaurants;
  const filteredRestaurants = baseRestaurants.filter(r => {
    if (filters.openNow && !r.is_open) return false;
    if (filters.highRating && parseFloat(r.rating) < 4) return false;
    if (filters.fastDelivery && r.delivery_time_mins > 30) return false;
    if (!hasAdvancedQuery && searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return r.name.toLowerCase().includes(term) || r.cuisine_type?.toLowerCase().includes(term);
    }
    return true;
  });
  const isLoading = loading || (hasAdvancedQuery && searching && !searchResults.length);

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Section */}
      <section className="relative rounded-3xl overflow-hidden glass-card p-8 sm:p-16 text-center">
        <div className="absolute inset-0 bg-gradient-to-r from-[#d97706]/20 to-transparent opacity-50"></div>
        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-5xl sm:text-6xl font-extrabold tracking-tight"
          >
            Food at your door, <br/><span className="text-[#d97706]">faster than ever</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-xl text-gray-400"
          >
            Discover the best food & drinks in Bangalore
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="max-w-xl mx-auto relative mt-8"
          >
            <div className="relative flex items-center w-full h-14 rounded-full focus-within:shadow-lg bg-white/10 overflow-hidden border border-white/20 backdrop-blur-md">
          <div className="grid place-items-center h-full w-12" style={{color:'var(--text-muted)'}}>
                <Search className="h-6 w-6" />
              </div>
              <input
                className="peer h-full w-full outline-none text-sm bg-transparent pr-4"
                style={{color:'var(--text-primary)'}}
                type="text"
                id="search"
                placeholder="Search restaurants, cuisines or dishes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Smart Filters */}
      <section>
        <div className="flex space-x-3 overflow-x-auto pb-4 scrollbar-hide">
          {FILTER_CHIPS.map(chip => (
            <button
              key={chip.key}
              onClick={() => setFilters(f => ({ ...f, [chip.key]: !f[chip.key] }))}
              className="flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium border transition-all"
              style={{
                background: filters[chip.key] ? 'var(--accent)' : 'var(--bg-card)',
                borderColor: filters[chip.key] ? 'var(--accent)' : 'var(--border-color)',
                color: filters[chip.key] ? '#fff' : 'var(--text-secondary)',
              }}
            >
              <span className="text-xs font-bold">{chip.icon}</span>
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {/* Food Category Slider */}
      <div className="-mx-4">
        <FoodCategorySlider
          onSelect={handleCategorySelect}
          activeCategory={activeCategory}
        />
      </div>

      {/* Restaurant Grid */}
      <section>
        <h2 className="text-2xl font-bold mb-6">Popular Restaurants</h2>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="glass-card h-72 animate-pulse bg-white/5"></div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-20 glass-card">
            <h3 className="text-xl text-red-400 mb-4">Failed to load restaurants</h3>
            <p className="text-gray-400 mb-4">Please make sure the backend server is running</p>
            <p className="text-sm text-gray-500">Error: {error?.message || 'Unknown error'}</p>
          </div>
        ) : filteredRestaurants.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRestaurants.map(restaurant => (
              <RestaurantCard key={restaurant.restaurant_id} restaurant={restaurant} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 glass-card">
            <h3 className="text-xl text-gray-400">No restaurants found matching your criteria.</h3>
          </div>
        )}
      </section>
    </div>
  );
}
