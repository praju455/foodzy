import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, Clock, Search, X } from 'lucide-react';
import MenuItem from '../components/MenuItem';
import { useCartStore } from '../store/cartStore';
import { useRestaurant, useMenu } from '../hooks/useRestaurants';
import { motion, AnimatePresence } from 'framer-motion';

export default function Restaurant() {
  const { id } = useParams();
  const navigate = useNavigate();
  const parsedId = id ? parseInt(id, 10) : 0;

  const { data: restaurant, isLoading: loadingRest } = useRestaurant(parsedId);
  const { data: menu = {}, isLoading: loadingMenu } = useMenu(parsedId);

  const addToCart = useCartStore(state => state.addToCart);
  const cartItems = useCartStore(state => state.items);
  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);
  const cartTotal = cartItems.reduce((total, item) => total + (parseFloat(item.price) * item.quantity), 0);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non-veg' | 'egg'>('all');

  const loading = loadingRest || loadingMenu;

  // Use original images from database
  const filteredMenu = useMemo(() => {
    let result = menu as Record<string, any[]>;
    
    // Apply diet filter
    if (dietFilter !== 'all') {
      const filtered: Record<string, any[]> = {};
      for (const [cat, items] of Object.entries(result)) {
        const filteredItems = items.filter(item => {
          if (dietFilter === 'veg') return item.is_veg === true;
          if (dietFilter === 'non-veg') return item.is_veg === false;
          if (dietFilter === 'egg') return item.name.toLowerCase().includes('egg');
          return true;
        });
        if (filteredItems.length > 0) filtered[cat] = filteredItems;
      }
      result = filtered;
    }
    
    // Apply search filter
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase();
    const searchFiltered: Record<string, any[]> = {};
    for (const [cat, items] of Object.entries(result)) {
      const filtered = items.filter(
        item =>
          item.name.toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
      );
      if (filtered.length > 0) searchFiltered[cat] = filtered;
    }
    return searchFiltered;
  }, [menu, searchQuery, dietFilter]);

  const categories = Object.keys(menu as Record<string, any[]>);
  const totalItems = Object.values(menu as Record<string, any[]>).reduce((sum, items) => sum + items.length, 0);
  const filteredCount = Object.values(filteredMenu).reduce((sum, items) => sum + items.length, 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-lg font-medium" style={{ color: 'var(--text-secondary)' }}>Loading menu...</p>
        </div>
      </div>
    );
  }

  if (!restaurant) return (
    <div className="text-center py-20">
      <p className="text-xl" style={{ color: 'var(--text-primary)' }}>Restaurant not found</p>
    </div>
  );

  return (
    <div className="relative pb-32 max-w-5xl mx-auto">

      {/* ── Hero Banner ── */}
      <div className="relative rounded-3xl overflow-hidden mb-8 shadow-2xl" style={{ height: '300px' }}>
        <img
          src={restaurant.image_url}
          alt={restaurant.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <h1 className="text-4xl sm:text-5xl font-black text-white mb-1 drop-shadow-lg">{restaurant.name}</h1>
          <p className="text-gray-300 text-base mb-4">{restaurant.cuisine_type} • {restaurant.city}</p>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              <span className="font-bold text-white text-sm">{Number(restaurant.rating).toFixed(1)}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20">
              <Clock className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-white text-sm">{restaurant.delivery_time_mins} mins</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20">
              <span className="text-white text-sm font-medium">{totalItems} items</span>
            </div>
            {!restaurant.is_open && (
              <div className="bg-red-500/80 text-white px-3 py-1.5 rounded-xl font-bold text-sm">
                Currently Closed
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Search Bar ── */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-amber-500" />
          <input
            type="text"
            placeholder="Search dishes, ingredients..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-12 py-4 rounded-2xl text-base font-medium shadow-lg border focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
            style={{
              background: 'var(--card-bg)',
              color: 'var(--text-primary)',
              borderColor: searchQuery ? '#d97706' : 'var(--border-color)',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-400/30 flex items-center justify-center hover:bg-gray-400/50 transition-colors"
            >
              <X className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
            </button>
          )}
        </div>
      </div>

      {/* ── FIXED Diet Filter + Category Pills ── */}
      <div 
        className="fixed left-0 right-0 z-40 shadow-lg"
        style={{ 
          top: '80px',
          background: 'var(--bg-primary)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div className="max-w-5xl mx-auto px-4 py-3 space-y-3">
          {/* Diet Filter Pills */}
          <div className="flex gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
            <button
              onClick={() => setDietFilter('all')}
              className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
              style={
                dietFilter === 'all'
                  ? { background: '#d97706', color: '#fff' }
                  : { background: 'var(--card-bg)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
              }
            >
              All
            </button>
            <button
              onClick={() => setDietFilter('veg')}
              className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5"
              style={
                dietFilter === 'veg'
                  ? { background: '#16a34a', color: '#fff' }
                  : { background: 'var(--card-bg)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
              }
            >
              <div className="w-3 h-3 border-2 border-current flex items-center justify-center rounded-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-current" />
              </div>
              Veg
            </button>
            <button
              onClick={() => setDietFilter('non-veg')}
              className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5"
              style={
                dietFilter === 'non-veg'
                  ? { background: '#dc2626', color: '#fff' }
                  : { background: 'var(--card-bg)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
              }
            >
              <div className="w-3 h-3 border-2 border-current flex items-center justify-center rounded-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-current" />
              </div>
              Non-Veg
            </button>
            <button
              onClick={() => setDietFilter('egg')}
              className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5"
              style={
                dietFilter === 'egg'
                  ? { background: '#f59e0b', color: '#fff' }
                  : { background: 'var(--card-bg)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
              }
            >
              🥚 Egg
            </button>
          </div>

          {/* Category Pills */}
          {categories.length > 1 && !searchQuery && (
            <div className="flex gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
              <button
                onClick={() => setActiveCategory(null)}
                className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                style={
                  activeCategory === null
                    ? { background: '#d97706', color: '#fff' }
                    : { background: 'var(--card-bg)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
                }
              >
                All
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
                  className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                  style={
                    activeCategory === cat
                      ? { background: '#d97706', color: '#fff' }
                      : { background: 'var(--card-bg)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
                  }
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Spacer to prevent content from going under fixed filter */}
      <div style={{ height: categories.length > 1 && !searchQuery ? '120px' : '70px' }} />

      {/* Search result count */}
      {searchQuery && (
        <div className="mb-5 flex items-center gap-2">
          <Search className="w-4 h-4 text-amber-500" />
          <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            {filteredCount} result{filteredCount !== 1 ? 's' : ''} for &ldquo;{searchQuery}&rdquo;
          </span>
        </div>
      )}

      {/* No results */}
      {Object.keys(filteredMenu).length === 0 && (
        <div className="text-center py-20 space-y-3">
          <div className="text-5xl">🍽️</div>
          <p className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>No dishes found</p>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Try a different search term</p>
          <button
            onClick={() => setSearchQuery('')}
            className="mt-2 px-5 py-2 bg-amber-500 text-white rounded-xl font-semibold text-sm hover:bg-amber-600 transition-colors"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* ── Menu Sections ── */}
      <div className="space-y-10">
        {Object.entries(filteredMenu)
          .filter(([cat]) => !activeCategory || cat === activeCategory)
          .map(([category, items]) => (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="flex items-center gap-3 mb-5">
                <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  {category}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                  {items.length}
                </span>
                <div className="flex-1 h-px" style={{ background: 'var(--border-color)' }} />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {items.map(item => (
                  <MenuItem key={item.item_id} item={item} onAdd={(i) => addToCart(i, parseInt(id!))} />
                ))}
              </div>
            </motion.div>
          ))}
      </div>

      {/* ── Floating Cart ── */}
      <AnimatePresence>
        {cartCount > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-6 left-0 right-0 z-40 px-4 pointer-events-none"
          >
            <div className="max-w-3xl mx-auto pointer-events-auto">
              <button
                onClick={() => navigate('/cart')}
                className="cursor-pointer w-full text-white p-4 rounded-2xl font-bold flex justify-between items-center shadow-2xl hover:scale-[1.02] transition-transform"
                style={{ background: 'linear-gradient(135deg, #d97706, #f59e0b)' }}
              >
                <div className="flex items-center gap-3">
                  <span className="bg-black/20 px-3 py-1 rounded-lg text-sm">{cartCount} {cartCount === 1 ? 'item' : 'items'}</span>
                  <span className="text-white/60">|</span>
                  <span className="font-black text-lg">₹{cartTotal.toFixed(2)}</span>
                </div>
                <span className="flex items-center gap-2 font-bold">
                  View Cart <span className="text-lg">→</span>
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
