import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';
import { useCartStore } from '../store/cartStore';

export default function MenuItem({ item, onAdd }) {
  const removeFromCart = useCartStore(state => state.removeFromCart);
  const cartItems = useCartStore(state => state.items);
  const cartItem = cartItems.find(i => i.item_id === item.item_id);
  const qty = cartItem?.quantity ?? 0;

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className="glass-card p-4 flex justify-between gap-4 border border-white/5 hover:border-white/20 transition-colors"
    >
      <div className="flex-1">
        <div className="flex items-center space-x-2 mb-1">
          <div className={`w-4 h-4 border flex items-center justify-center rounded-sm ${item.is_veg ? 'border-green-500' : 'border-red-500'}`}>
            <div className={`w-2 h-2 rounded-full ${item.is_veg ? 'bg-green-500' : 'bg-red-500'}`}></div>
          </div>
          <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{item.name}</h4>
        </div>
        <p className="text-[#d97706] font-medium mb-2">₹{Number(item.price).toFixed(2)}</p>
        <p className="text-sm line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{item.description}</p>
      </div>

      <div className="relative w-32 h-32 flex-shrink-0 rounded-xl overflow-hidden">
        {item.image_url ? (
          <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-white/5 flex items-center justify-center text-xs text-gray-400">No Image</div>
        )}

        {/* ADD / Qty Controls */}
        <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
          <AnimatePresence mode="wait">
            {qty === 0 ? (
              <motion.button
                key="add"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => onAdd(item)}
                className="cursor-pointer bg-white text-amber-600 px-4 py-1.5 rounded-lg font-bold shadow-lg text-sm border border-gray-200 hover:bg-amber-50 flex items-center space-x-1 uppercase whitespace-nowrap"
              >
                <span>Add</span>
                <Plus className="w-4 h-4" />
              </motion.button>
            ) : (
              <motion.div
                key="controls"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex items-center bg-[#d97706] rounded-lg shadow-lg overflow-hidden"
              >
                <button
                  onClick={() => removeFromCart(item.item_id)}
                  className="cursor-pointer px-2.5 py-1.5 text-white hover:bg-[#b45309] transition-colors font-bold"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-2.5 py-1.5 text-white font-bold text-sm min-w-[24px] text-center">{qty}</span>
                <button
                  onClick={() => onAdd(item)}
                  className="cursor-pointer px-2.5 py-1.5 text-white hover:bg-[#b45309] transition-colors font-bold"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
