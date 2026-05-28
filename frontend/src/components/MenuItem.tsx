import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';
import { useCartStore } from '../store/cartStore';

const DEFAULT_FOOD_IMG = 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&w=500&h=500&fit=crop';

export default function MenuItem({ item, onAdd }: { item: any; onAdd: (item: any) => void }) {
  const removeFromCart = useCartStore(state => state.removeFromCart);
  const cartItems = useCartStore(state => state.items);
  const cartItem = cartItems.find(i => i.item_id === item.item_id);
  const qty = cartItem?.quantity ?? 0;

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.15 }}
      className="flex justify-between gap-4 p-4 rounded-2xl border transition-all"
      style={{
        background: 'var(--card-bg)',
        borderColor: qty > 0 ? '#d97706' : 'var(--border-color)',
        boxShadow: qty > 0 ? '0 0 0 1px #d97706' : undefined,
      }}
    >
      {/* Left: Info */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          {/* Veg / Non-veg indicator */}
          <div className="flex items-center gap-2 mb-1.5">
            <div
              className={`w-4 h-4 border-2 flex items-center justify-center rounded-sm flex-shrink-0 ${
                item.is_veg ? 'border-green-500' : 'border-red-500'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${item.is_veg ? 'bg-green-500' : 'bg-red-500'}`} />
            </div>
            <h4
              className="text-base font-bold leading-tight truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {item.name}
            </h4>
          </div>

          <p className="text-amber-600 font-bold text-base mb-1.5">
            ₹{Number(item.price).toFixed(0)}
          </p>

          <p
            className="text-sm leading-relaxed line-clamp-2"
            style={{ color: 'var(--text-secondary)' }}
          >
            {item.description}
          </p>
        </div>
      </div>

      {/* Right: Image + Add button */}
      <div className="relative w-28 h-28 flex-shrink-0">
        <div className="w-full h-full rounded-xl overflow-hidden shadow-md">
          <img
            src={item.image_url || DEFAULT_FOOD_IMG}
            alt={item.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = DEFAULT_FOOD_IMG;
            }}
          />
        </div>

        {/* ADD / Qty Controls — overlapping bottom of image */}
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-10">
          <AnimatePresence mode="wait">
            {qty === 0 ? (
              <motion.button
                key="add"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => onAdd(item)}
                className="cursor-pointer bg-white text-amber-600 px-4 py-1.5 rounded-lg font-bold shadow-lg text-sm border border-gray-200 hover:bg-amber-50 flex items-center gap-1 uppercase whitespace-nowrap"
              >
                Add <Plus className="w-3.5 h-3.5" />
              </motion.button>
            ) : (
              <motion.div
                key="controls"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex items-center rounded-lg shadow-lg overflow-hidden"
                style={{ background: '#d97706' }}
              >
                <button
                  onClick={() => removeFromCart(item.item_id)}
                  className="cursor-pointer px-2.5 py-1.5 text-white hover:bg-amber-700 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2.5 py-1.5 text-white font-bold text-sm min-w-[24px] text-center">
                  {qty}
                </span>
                <button
                  onClick={() => onAdd(item)}
                  className="cursor-pointer px-2.5 py-1.5 text-white hover:bg-amber-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
