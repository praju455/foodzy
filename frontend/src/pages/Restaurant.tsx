import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, Clock, Search, X } from 'lucide-react';
import MenuItem from '../components/MenuItem';
import { useCartStore } from '../store/cartStore';
import { useRestaurant, useMenu } from '../hooks/useRestaurants';
import { motion, AnimatePresence } from 'framer-motion';

// Reliable Pexels food images by keyword (no person photos)
const FOOD_IMAGE_MAP: [string, string][] = [
  ['biryani', 'https://images.pexels.com/photos/7625056/pexels-photo-7625056.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['dum biryani', 'https://images.pexels.com/photos/7625056/pexels-photo-7625056.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['whopper', 'https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['burger', 'https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['zinger', 'https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['pizza', 'https://images.pexels.com/photos/2147491/pexels-photo-2147491.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['margherita', 'https://images.pexels.com/photos/2147491/pexels-photo-2147491.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['pepperoni', 'https://images.pexels.com/photos/1146760/pexels-photo-1146760.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['wings', 'https://images.pexels.com/photos/2338407/pexels-photo-2338407.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['chicken', 'https://images.pexels.com/photos/2338407/pexels-photo-2338407.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['nuggets', 'https://images.pexels.com/photos/2338407/pexels-photo-2338407.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['kebab', 'https://images.pexels.com/photos/410648/pexels-photo-410648.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['seekh', 'https://images.pexels.com/photos/410648/pexels-photo-410648.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['bbq', 'https://images.pexels.com/photos/410648/pexels-photo-410648.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['platter', 'https://images.pexels.com/photos/410648/pexels-photo-410648.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['fries', 'https://images.pexels.com/photos/1583884/pexels-photo-1583884.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['chips', 'https://images.pexels.com/photos/1583884/pexels-photo-1583884.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['paneer', 'https://images.pexels.com/photos/9609838/pexels-photo-9609838.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['tikka', 'https://images.pexels.com/photos/9609838/pexels-photo-9609838.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['pasta', 'https://images.pexels.com/photos/1279330/pexels-photo-1279330.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['noodles', 'https://images.pexels.com/photos/1279330/pexels-photo-1279330.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['penne', 'https://images.pexels.com/photos/1279330/pexels-photo-1279330.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['brownie', 'https://images.pexels.com/photos/45202/brownie-dessert-cake-sweet-45202.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['lava', 'https://images.pexels.com/photos/45202/brownie-dessert-cake-sweet-45202.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['cake', 'https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['truffle', 'https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['muffin', 'https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['cupcake', 'https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['tart', 'https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['ice cream', 'https://images.pexels.com/photos/1352278/pexels-photo-1352278.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['scoop', 'https://images.pexels.com/photos/1352278/pexels-photo-1352278.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['mcflurry', 'https://images.pexels.com/photos/1352278/pexels-photo-1352278.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['sundae', 'https://images.pexels.com/photos/1352278/pexels-photo-1352278.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['gulab jamun', 'https://images.pexels.com/photos/6659352/pexels-photo-6659352.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['double ka meetha', 'https://images.pexels.com/photos/6659352/pexels-photo-6659352.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['coffee', 'https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['latte', 'https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['frappuccino', 'https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['cold brew', 'https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['chai', 'https://images.pexels.com/photos/1638280/pexels-photo-1638280.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['tea', 'https://images.pexels.com/photos/1638280/pexels-photo-1638280.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['lassi', 'https://images.pexels.com/photos/6802983/pexels-photo-6802983.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['shake', 'https://images.pexels.com/photos/1337824/pexels-photo-1337824.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['mojito', 'https://images.pexels.com/photos/1233319/pexels-photo-1233319.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['coke', 'https://images.pexels.com/photos/50593/coca-cola-cold-drink-soft-drink-coke-50593.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['pepsi', 'https://images.pexels.com/photos/50593/coca-cola-cold-drink-soft-drink-coke-50593.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['juice', 'https://images.pexels.com/photos/96974/pexels-photo-96974.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['watermelon juice', 'https://images.pexels.com/photos/96974/pexels-photo-96974.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['dal', 'https://images.pexels.com/photos/5560763/pexels-photo-5560763.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['naan', 'https://images.pexels.com/photos/5560763/pexels-photo-5560763.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['samosa', 'https://images.pexels.com/photos/14477865/pexels-photo-14477865.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['kachori', 'https://images.pexels.com/photos/14477865/pexels-photo-14477865.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['roll', 'https://images.pexels.com/photos/461198/pexels-photo-461198.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['wrap', 'https://images.pexels.com/photos/461198/pexels-photo-461198.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['sub', 'https://images.pexels.com/photos/461198/pexels-photo-461198.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['sandwich', 'https://images.pexels.com/photos/1775043/pexels-photo-1775043.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['garlic bread', 'https://images.pexels.com/photos/4109998/pexels-photo-4109998.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['croissant', 'https://images.pexels.com/photos/2135677/pexels-photo-2135677.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['momo', 'https://images.pexels.com/photos/955137/pexels-photo-955137.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['dumpling', 'https://images.pexels.com/photos/955137/pexels-photo-955137.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['spring roll', 'https://images.pexels.com/photos/955137/pexels-photo-955137.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['manchurian', 'https://images.pexels.com/photos/2338407/pexels-photo-2338407.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['soup', 'https://images.pexels.com/photos/539451/pexels-photo-539451.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['nachos', 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['mac and cheese', 'https://images.pexels.com/photos/1279330/pexels-photo-1279330.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['fish', 'https://images.pexels.com/photos/2338407/pexels-photo-2338407.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['onion ring', 'https://images.pexels.com/photos/6544378/pexels-photo-6544378.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['iced tea', 'https://images.pexels.com/photos/1233319/pexels-photo-1233319.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['cookie', 'https://images.pexels.com/photos/230325/pexels-photo-230325.jpeg?auto=compress&w=500&h=500&fit=crop'],
  ['oatmeal cookie', 'https://images.pexels.com/photos/230325/pexels-photo-230325.jpeg?auto=compress&w=500&h=500&fit=crop'],
];

const DEFAULT_FOOD_IMG = 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&w=500&h=500&fit=crop';

function getReliableImageUrl(name: string): string {
  const lower = name.toLowerCase();
  for (const [keyword, url] of FOOD_IMAGE_MAP) {
    if (lower.includes(keyword)) return url;
  }
  return DEFAULT_FOOD_IMG;
}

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

  const loading = loadingRest || loadingMenu;

  // Patch all item images to reliable food photos
  const patchedMenu = useMemo(() => {
    const result: Record<string, any[]> = {};
    for (const [cat, items] of Object.entries(menu as Record<string, any[]>)) {
      result[cat] = items.map(item => ({
        ...item,
        image_url: getReliableImageUrl(item.name),
      }));
    }
    return result;
  }, [menu]);

  // Filter by search
  const filteredMenu = useMemo(() => {
    if (!searchQuery.trim()) return patchedMenu;
    const q = searchQuery.toLowerCase();
    const result: Record<string, any[]> = {};
    for (const [cat, items] of Object.entries(patchedMenu)) {
      const filtered = items.filter(
        item =>
          item.name.toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
      );
      if (filtered.length > 0) result[cat] = filtered;
    }
    return result;
  }, [patchedMenu, searchQuery]);

  const categories = Object.keys(patchedMenu);
  const totalItems = Object.values(patchedMenu).reduce((sum, items) => sum + items.length, 0);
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
          onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FOOD_IMG; }}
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
      <div className="sticky top-20 z-30 mb-6 space-y-3">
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

        {/* Category Pills */}
        {categories.length > 1 && !searchQuery && (
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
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
