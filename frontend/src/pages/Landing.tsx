import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  Pizza, Utensils, Clock, Star, ChevronDown, MapPin, Package,
  Zap, Gift, Heart, Coffee, Shield, Sun, Moon, ChevronLeft,
  ChevronRight, ArrowRight, Flame, Tag, TrendingUp, Award
} from 'lucide-react';
import { useThemeStore } from '../store/themeStore';
import FoodCategorySlider from '../components/FoodCategorySlider';

// ─── DATA ─────────────────────────────────────────────────────────────────────

const SLIDES = [
  { img: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1600&q=80', label: 'Street-side signatures' },
  { img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1600&q=80', label: 'Stacked comfort plates' },
  { img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=1600&q=80', label: 'Slow-cooked biryani bowls' },
  { img: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=1600&q=80', label: 'Oven-fresh slices' },
];

const TOP_FOODS = [
  { name: 'Butter Chicken Biryani', tag: '#1 Most Ordered', img: 'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=600&q=80', price: '₹350', restaurant: 'Meghana Foods', restaurantId: 3 },
  { name: 'BBQ Smash Burger', tag: "Chef's Pick", img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80', price: '₹199', restaurant: 'Burger King', restaurantId: 1 },
  { name: 'Wood-fired Margherita', tag: 'Crowd Favourite', img: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80', price: '₹249', restaurant: 'Pizza Hut', restaurantId: 10 },
  { name: 'Paneer Tikka Platter', tag: 'Veg Special', img: 'https://images.unsplash.com/photo-1567158780111-e40656a2be29?w=600&q=80', price: '₹250', restaurant: 'Meghana Foods', restaurantId: 3 },
  { name: 'Choco Lava Cake', tag: 'Dessert of the Month', img: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=600&q=80', price: '₹109', restaurant: 'Dominos', restaurantId: 2 },
  { name: 'Chicken Zinger', tag: 'Spice Lovers Pick', img: 'https://images.unsplash.com/photo-1513639776629-7b61b0ac49cb?w=600&q=80', price: '₹199', restaurant: 'KFC', restaurantId: 7 },
];

const TOP_RESTAURANTS = [
  { id: 3, name: 'Meghana Foods', cuisine: 'Indian', rating: 4.8, time: '45 min', img: 'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=600&q=80', badge: '🏆 #1 Rated' },
  { id: 5, name: 'Truffles', cuisine: 'Café & Burgers', rating: 4.6, time: '35 min', img: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&q=80', badge: '🔥 Trending' },
  { id: 2, name: 'Dominos', cuisine: 'Italian', rating: 4.1, time: '25 min', img: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80', badge: '⚡ Fast Delivery' },
  { id: 6, name: 'Natural Ice Cream', cuisine: 'Desserts', rating: 4.9, time: '20 min', img: 'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=600&q=80', badge: '⭐ Top Rated' },
  { id: 13, name: 'Barbeque Nation', cuisine: 'BBQ', rating: 4.7, time: '50 min', img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80', badge: '👑 Premium' },
];

const REVIEWS = [
  { name: 'Rahul S.', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul', rating: 5, comment: 'Ordered Meghana biryani at 11pm and it arrived hot in 40 mins. Absolutely mind-blowing! CraveBite is my go-to now.', date: '2 days ago', dish: 'Chicken Biryani' },
  { name: 'Priya M.', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Priya', rating: 5, comment: 'The real-time tracking is so smooth, and the food always arrives exactly as ordered. Never going back to other apps!', date: '5 days ago', dish: 'Paneer Tikka' },
  { name: 'Arjun K.', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Arjun', rating: 4, comment: 'Amazing variety of restaurants. Found a hidden gem — Truffles burgers are INSANE. Delivery was on point too.', date: '1 week ago', dish: 'Cheese Burger' },
  { name: 'Sneha R.', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sneha', rating: 5, comment: 'Used the coupon code and got 50% off my first order! The app is super clean and fast. Loved every bite 😍', date: '1 week ago', dish: 'Choco Lava Cake' },
  { name: 'Vikram P.', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Vikram', rating: 5, comment: 'Delivery was under 30 mins for Barbeque Nation! The driver was so friendly and the food packaging was excellent.', date: '2 weeks ago', dish: 'BBQ Chicken Platter' },
];

const FEATURES = [
  { icon: Zap, label: 'Lightning Fast', desc: 'Avg. 30-min delivery across Bangalore' },
  { icon: Utensils, label: 'Smart Filters', desc: 'Veg, non-veg, price range, ratings & more' },
  { icon: Gift, label: 'Best Deals', desc: 'Daily exclusive offers & flash discounts' },
  { icon: Star, label: 'Top Rated', desc: 'Verified 4.5+ rated restaurants only' },
  { icon: Heart, label: 'Save Favourites', desc: 'Quick reorder from your go-to spots' },
  { icon: Coffee, label: 'Wide Variety', desc: 'Biryani, pizza, burgers, desserts & cafes' },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <Star key={s} className={`w-4 h-4 ${s <= rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
      ))}
    </div>
  );
}

function AnimatedStat({ end, suffix, label }: { end: number; suffix: string; label: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = end / 60;
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setCount(end); clearInterval(timer); } else { setCount(Math.floor(start)); }
    }, 20);
    return () => clearInterval(timer);
  }, [inView, end]);

  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 30 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }}
      className="text-center p-8 rounded-3xl relative overflow-hidden group"
      style={{ background: 'linear-gradient(135deg, rgba(217,119,6,0.12) 0%, rgba(245,158,11,0.06) 100%)', border: '1px solid rgba(217,119,6,0.2)' }}>
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ background: 'linear-gradient(135deg, rgba(217,119,6,0.18) 0%, rgba(245,158,11,0.09) 100%)' }} />
      <div className="relative">
        <div className="text-6xl font-black text-[#d97706] mb-2 tabular-nums">{count.toLocaleString()}{suffix}</div>
        <div className="text-sm font-semibold tracking-widest uppercase opacity-70">{label}</div>
      </div>
    </motion.div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export default function Landing() {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useThemeStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [reviewIdx, setReviewIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSlideIdx((i) => (i + 1) % SLIDES.length), 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setReviewIdx((i) => (i + 1) % REVIEWS.length), 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="landing-page" style={{ color: 'var(--text-primary)' }}>

      {/* ─── NAVBAR ─── */}
      <div className="absolute top-5 left-0 right-0 z-30 px-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-white/15 bg-black/35 px-4 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#d97706] to-[#f59e0b]">
              <Pizza className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-black text-white">Crave<span className="text-[#f59e0b]">Bite</span></span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-all hover:bg-white/20">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button onClick={() => navigate('/admin/login')}
              className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-white/20">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Admin Login</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── HERO ─── */}
      <section className="relative h-screen overflow-hidden flex items-center justify-center -mt-8">
        {SLIDES.map((slide, i) => (
          <div key={i} className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: i === slideIdx ? 1 : 0 }}>
            <div className="w-full h-full bg-center bg-cover"
              style={{ backgroundImage: `url(${slide.img})`, animation: i === slideIdx ? 'kenBurns 6s ease-in-out forwards' : 'none' }} />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-black/75 z-10" />
        <div className="relative z-20 text-center px-4 max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }}
            className="flex items-center justify-center space-x-3 mb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#d97706] to-[#f59e0b] flex items-center justify-center shadow-2xl shadow-[#d97706]/40">
              <Pizza className="text-white w-8 h-8" />
            </div>
            <span className="text-4xl font-black text-white tracking-tight">Crave<span className="text-[#f59e0b]">Bite</span></span>
          </motion.div>
          <motion.p key={slideIdx} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="text-[#f59e0b] font-semibold text-sm tracking-widest uppercase mb-3">
            {SLIDES[slideIdx].label}
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.7 }}
            className="text-5xl sm:text-7xl font-black text-white leading-tight mb-4">
            Pick a plate,<br /><span className="text-[#f59e0b]">not a queue.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6 }}
            className="text-lg text-gray-300 mb-10 max-w-xl mx-auto">
            Order from your favorite restaurants in Bangalore. Fast delivery, great food, unbeatable convenience.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={() => navigate('/restaurants')}
              className="px-10 py-4 bg-[#d97706] text-white text-lg font-bold rounded-full hover:bg-[#f59e0b] transition-all shadow-[0_0_30px_rgba(217,119,6,0.5)] hover:shadow-[0_0_50px_rgba(217,119,6,0.7)] hover:scale-105 active:scale-95">
              Explore Restaurants
            </button>
          </motion.div>
          <div className="flex justify-center space-x-2 mt-10">
            {SLIDES.map((_, i) => (
              <button key={i} onClick={() => setSlideIdx(i)}
                className={`h-2 rounded-full transition-all duration-300 ${i === slideIdx ? 'bg-[#d97706] w-7' : 'bg-white/40 w-2'}`} />
            ))}
          </div>
        </div>
        <motion.div animate={{ y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 text-white/60 flex flex-col items-center text-sm">
          <span>Scroll down</span>
          <ChevronDown className="w-5 h-5 mt-1" />
        </motion.div>
      </section>

      {/* ─── FOOD CATEGORY SLIDER ─── */}
      <FoodCategorySlider />

      {/* ─── DEAL OF THE DAY BANNER ─── */}
      <section className="relative overflow-hidden py-14 px-4"
        style={{ background: 'linear-gradient(135deg, #7c2d12 0%, #d97706 50%, #92400e 100%)' }}>
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1600&q=30')", backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="relative max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-white/20 backdrop-blur-sm text-white text-xs font-bold px-3 py-1 rounded-full tracking-widest uppercase flex items-center gap-1">
                <Flame className="w-3 h-3" /> Today's Deal
              </span>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight mb-3">
              Restaurant of the Day<br />
              <span className="text-yellow-200">Meghana Foods</span>
            </h2>
            <p className="text-white/80 text-lg mb-6 max-w-md">
              Bangalore's most-loved biryani house. Slow-cooked, aromatic, unforgettable. 
              <strong className="text-yellow-200"> Flat 50% off</strong> on your first order today!
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <button onClick={() => navigate('/restaurant/3')}
                className="px-8 py-3 bg-white text-[#d97706] font-black rounded-full hover:scale-105 transition-transform shadow-xl text-lg">
                Grab the Deal →
              </button>
              <span className="bg-white/15 backdrop-blur text-white text-sm font-bold px-4 py-2 rounded-full border border-white/30">
                Use: <span className="text-yellow-200">CRAVE50</span>
              </span>
            </div>
          </div>
          <div className="flex-shrink-0 relative">
            <div className="w-64 h-64 rounded-3xl overflow-hidden shadow-2xl border-4 border-white/20">
              <img src="https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=600&q=80" alt="Meghana Foods"
                className="w-full h-full object-cover" />
            </div>
            <div className="absolute -top-4 -right-4 w-20 h-20 bg-yellow-300 rounded-full flex flex-col items-center justify-center shadow-xl animate-bounce">
              <span className="text-[#7c2d12] font-black text-xl leading-none">50%</span>
              <span className="text-[#7c2d12] font-bold text-xs">OFF</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── DISH OF THE DAY ─── */}
      <section className="py-20 px-4 max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="flex items-center justify-between mb-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-5 h-5 text-[#d97706]" />
              <span className="text-[#d97706] font-bold text-sm tracking-widest uppercase">Dish of the Day</span>
            </div>
            <h2 className="text-4xl font-black">Today's <span className="text-[#d97706]">Star Dish</span></h2>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="rounded-3xl overflow-hidden relative group cursor-pointer"
          style={{ background: 'linear-gradient(135deg, rgba(217,119,6,0.08), rgba(0,0,0,0.04))', border: '1px solid rgba(217,119,6,0.2)' }}
          onClick={() => navigate('/restaurant/3')}>
          <div className="flex flex-col md:flex-row items-center gap-0">
            <div className="relative w-full md:w-1/2 h-72 md:h-96 overflow-hidden">
              <img src="https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&q=80"
                alt="Chicken Biryani" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/30 md:block hidden" />
            </div>
            <div className="w-full md:w-1/2 p-8 md:p-12">
              <span className="inline-flex items-center gap-1 bg-[#d97706] text-white text-xs font-bold px-3 py-1 rounded-full mb-4">
                <Flame className="w-3 h-3" /> #1 Most Ordered Today
              </span>
              <h3 className="text-4xl md:text-5xl font-black mb-3 leading-tight">Chicken Dum<br />Biryani</h3>
              <p className="opacity-70 mb-4 text-lg">Slow-cooked for 3 hours in aged basmati with 22 aromatic spices. A bowl that tells a story with every grain.</p>
              <div className="flex items-center gap-3 mb-6">
                <StarRating rating={5} />
                <span className="text-sm opacity-60">(2,847 orders today)</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-3xl font-black text-[#d97706]">₹350</span>
                  <span className="text-sm opacity-50 ml-2">at Meghana Foods</span>
                </div>
                <button className="px-6 py-3 bg-[#d97706] text-white font-bold rounded-full hover:bg-[#f59e0b] transition-colors flex items-center gap-2">
                  Order Now <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ─── TOP TRENDING FOODS ─── */}
      <section className="py-16 px-4" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="flex items-center justify-between mb-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-[#d97706]" />
                <span className="text-[#d97706] font-bold text-sm tracking-widest uppercase">Trending Now</span>
              </div>
              <h2 className="text-4xl font-black">Top <span className="text-[#d97706]">Dishes</span> in Bangalore</h2>
            </div>
            <button onClick={() => navigate('/restaurants')}
              className="hidden md:flex items-center gap-2 text-[#d97706] font-semibold hover:gap-3 transition-all">
              View All <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            {TOP_FOODS.map((food, i) => (
              <motion.div key={food.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="group cursor-pointer rounded-2xl overflow-hidden"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                onClick={() => navigate(`/restaurant/${food.restaurantId}`)}>
                <div className="relative h-44 overflow-hidden">
                  <img src={food.img} alt={food.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <span className="absolute top-3 left-3 bg-[#d97706] text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                    <Tag className="w-3 h-3" /> {food.tag}
                  </span>
                  <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur text-white text-sm font-bold px-2 py-1 rounded-lg">
                    {food.price}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-base mb-1 group-hover:text-[#d97706] transition-colors line-clamp-1">{food.name}</h3>
                  <p className="text-xs opacity-60 flex items-center gap-1">
                    <Utensils className="w-3 h-3" /> {food.restaurant}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── TOP RESTAURANTS ─── */}
      <section className="py-20 px-4 max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="flex items-center justify-between mb-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-5 h-5 text-[#d97706]" />
              <span className="text-[#d97706] font-bold text-sm tracking-widest uppercase">Curated for You</span>
            </div>
            <h2 className="text-4xl font-black">Top <span className="text-[#d97706]">Restaurants</span></h2>
          </div>
          <button onClick={() => navigate('/restaurants')}
            className="hidden md:flex items-center gap-2 text-[#d97706] font-semibold hover:gap-3 transition-all">
            See All <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>

        <div className="flex flex-col gap-5">
          {TOP_RESTAURANTS.map((r, i) => (
            <motion.div key={r.id}
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group flex items-center gap-5 p-4 rounded-2xl cursor-pointer transition-all hover:shadow-lg"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
              onClick={() => navigate(`/restaurant/${r.id}`)}>
              <div className="relative w-24 h-24 rounded-xl overflow-hidden flex-shrink-0">
                <img src={r.img} alt={r.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-black text-lg group-hover:text-[#d97706] transition-colors">{r.name}</h3>
                  <span className="text-xs bg-[#d97706]/15 text-[#d97706] px-2 py-1 rounded-full font-semibold whitespace-nowrap flex-shrink-0">{r.badge}</span>
                </div>
                <p className="text-sm opacity-60 mb-2">{r.cuisine}</p>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span className="font-bold text-sm">{r.rating}</span>
                  </div>
                  <div className="flex items-center gap-1 text-sm opacity-60">
                    <Clock className="w-4 h-4" />
                    <span>{r.time}</span>
                  </div>
                </div>
              </div>
              <div className="hidden sm:flex items-center">
                <div className="w-10 h-10 rounded-full flex items-center justify-center transition-colors group-hover:bg-[#d97706]"
                  style={{ background: 'var(--bg-secondary)' }}>
                  <ArrowRight className="w-5 h-5 group-hover:text-white transition-colors" style={{ color: 'var(--text-muted)' }} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── STATS ─── */}
      <section className="py-20 px-4" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-14">
            <h2 className="text-4xl font-extrabold mb-4">Built around the <span className="text-[#d97706]">food journey</span></h2>
            <p style={{ color: 'var(--text-secondary)' }} className="text-lg max-w-xl mx-auto">
              From browsing to doorstep — every step is designed for your craving.
            </p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <AnimatedStat end={20} suffix="+" label="Partner Restaurants" />
            <AnimatedStat end={500} suffix="+" label="Happy Customers" />
            <AnimatedStat end={30} suffix=" min" label="Average Delivery" />
          </div>
        </div>
      </section>

      {/* ─── CUSTOMER REVIEWS ─── */}
      <section className="py-20 px-4 max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
            <span className="text-[#d97706] font-bold text-sm tracking-widest uppercase">Real Reviews</span>
          </div>
          <h2 className="text-4xl font-black">What our <span className="text-[#d97706]">food lovers</span> say</h2>
          <p className="mt-3 opacity-60 max-w-md mx-auto">Thousands of happy customers. Real orders, real feelings.</p>
        </motion.div>

        {/* Desktop: 3-up grid */}
        <div className="hidden md:grid grid-cols-3 gap-6">
          {REVIEWS.slice(0, 3).map((review, i) => (
            <motion.div key={review.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-6 rounded-2xl flex flex-col gap-4 relative"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
              <div className="text-4xl absolute top-4 right-5 opacity-20 font-serif select-none">"</div>
              <StarRating rating={review.rating} />
              <p className="text-sm leading-relaxed opacity-80 flex-1">"{review.comment}"</p>
              <div className="flex items-center gap-3 mt-2 pt-4" style={{ borderTop: '1px solid var(--border-color)' }}>
                <img src={review.avatar} alt={review.name} className="w-10 h-10 rounded-full bg-[#d97706]/20" />
                <div>
                  <div className="font-bold text-sm">{review.name}</div>
                  <div className="text-xs opacity-50 flex items-center gap-1">
                    <Utensils className="w-3 h-3" /> {review.dish} · {review.date}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Mobile: Auto-carousel */}
        <div className="md:hidden relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div key={reviewIdx}
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.4 }}
              className="p-6 rounded-2xl flex flex-col gap-4"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
              <StarRating rating={REVIEWS[reviewIdx].rating} />
              <p className="text-sm leading-relaxed opacity-80">"{REVIEWS[reviewIdx].comment}"</p>
              <div className="flex items-center gap-3 mt-2 pt-4" style={{ borderTop: '1px solid var(--border-color)' }}>
                <img src={REVIEWS[reviewIdx].avatar} alt={REVIEWS[reviewIdx].name} className="w-10 h-10 rounded-full bg-[#d97706]/20" />
                <div>
                  <div className="font-bold text-sm">{REVIEWS[reviewIdx].name}</div>
                  <div className="text-xs opacity-50">{REVIEWS[reviewIdx].dish} · {REVIEWS[reviewIdx].date}</div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
          <div className="flex justify-center gap-2 mt-4">
            {REVIEWS.map((_, i) => (
              <button key={i} onClick={() => setReviewIdx(i)}
                className={`h-2 rounded-full transition-all ${i === reviewIdx ? 'bg-[#d97706] w-6' : 'bg-gray-300 w-2'}`} />
            ))}
          </div>
        </div>

        {/* Extra 2 reviews on desktop */}
        <div className="hidden md:grid grid-cols-2 gap-6 mt-6">
          {REVIEWS.slice(3, 5).map((review, i) => (
            <motion.div key={review.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-6 rounded-2xl flex flex-col gap-4 relative"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
              <div className="text-4xl absolute top-4 right-5 opacity-20 font-serif select-none">"</div>
              <StarRating rating={review.rating} />
              <p className="text-sm leading-relaxed opacity-80 flex-1">"{review.comment}"</p>
              <div className="flex items-center gap-3 mt-2 pt-4" style={{ borderTop: '1px solid var(--border-color)' }}>
                <img src={review.avatar} alt={review.name} className="w-10 h-10 rounded-full bg-[#d97706]/20" />
                <div>
                  <div className="font-bold text-sm">{review.name}</div>
                  <div className="text-xs opacity-50 flex items-center gap-1">
                    <Utensils className="w-3 h-3" /> {review.dish} · {review.date}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── FEATURES GRID ─── */}
      <section className="py-20 px-4" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-14">
            <h2 className="text-4xl font-extrabold mb-4">A food app with a <span className="text-[#d97706]">smart platform</span></h2>
            <p style={{ color: 'var(--text-secondary)' }} className="text-lg">Simple interface, powerful features, seamless experience.</p>
          </motion.div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <motion.div key={f.label}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="glass-card p-6 rounded-2xl flex flex-col items-center text-center group hover:border-[#d97706]/40 transition-all cursor-default">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#d97706]/20 to-[#f59e0b]/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <f.icon className="w-7 h-7 text-[#d97706]" />
                </div>
                <h3 className="font-bold text-lg mb-1">{f.label}</h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section className="py-24 px-4 max-w-4xl mx-auto text-center">
        <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="text-4xl font-extrabold mb-16">
          From craving to <span className="text-[#d97706]">confirmed order</span>
        </motion.h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
          {[
            { icon: MapPin, step: '01', title: 'Choose Restaurant', desc: 'Browse top-rated spots and explore diverse menus' },
            { icon: Package, step: '02', title: 'Build Your Order', desc: 'Pick dishes, customize them, apply coupons' },
            { icon: Clock, step: '03', title: 'Track Delivery', desc: 'Real-time tracking from kitchen to your door' },
          ].map((item, i) => (
            <motion.div key={item.step}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="flex flex-col items-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-full bg-[#d97706]/10 border-2 border-[#d97706]/30 flex items-center justify-center">
                  <item.icon className="w-9 h-9 text-[#d97706]" />
                </div>
                <span className="absolute -top-2 -right-2 w-7 h-7 bg-[#d97706] text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {item.step}
                </span>
              </div>
              <h3 className="font-bold text-xl mb-2">{item.title}</h3>
              <p style={{ color: 'var(--text-secondary)' }}>{item.desc}</p>
            </motion.div>
          ))}
        </div>
        <motion.button
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          onClick={() => navigate('/restaurants')}
          className="mt-16 px-12 py-4 bg-[#d97706] text-white text-lg font-bold rounded-full hover:bg-[#f59e0b] transition-all shadow-[0_0_30px_rgba(217,119,6,0.4)] hover:scale-105 active:scale-95">
          Browse Restaurants →
        </motion.button>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="mt-8" style={{ background: '#0a0a0a', color: '#fff' }}>
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center space-x-2 mb-4">
                <Pizza className="w-7 h-7 text-[#d97706]" />
                <span className="text-xl font-black">Crave<span className="text-[#f59e0b]">Bite</span></span>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                Your favorite food delivery platform for quick and delicious meals in Bangalore.
              </p>
            </div>
            {[
              { title: 'Company', links: ['About Us', 'Careers', 'Blog', 'Press'] },
              { title: 'For Restaurants', links: ['Partner With Us', 'Restaurant Login', 'Consulting'] },
              { title: 'Support', links: ['Help & Support', 'Privacy Policy', 'Terms of Service', 'Report a Fraud'] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="font-bold text-white mb-4">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map((l) => (
                    <li key={l}><span className="text-gray-400 text-sm hover:text-[#d97706] cursor-pointer transition-colors">{l}</span></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-gray-500 text-sm">© 2025 CraveBite. All rights reserved.</p>
            <div className="flex items-center gap-2 text-gray-500 text-sm">
              <span>Made with</span>
              <Heart className="w-4 h-4 text-[#d97706] fill-[#d97706]" />
              <span>in Bangalore</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
