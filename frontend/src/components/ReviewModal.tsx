import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, X } from 'lucide-react';
import { api } from '../api/axiosInstance';

interface Props {
  restaurantId: number;
  restaurantName: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export default function ReviewModal({ restaurantId, restaurantName, onClose, onSubmitted }: Props) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!rating) return;
    setLoading(true);
    try {
      await api.post('/restaurants/reviews', { restaurant_id: restaurantId, rating, comment, photo_url: photoUrl });
      onSubmitted();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)' }}
    >
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="glass-card rounded-2xl p-6 w-full max-w-md space-y-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            Rate {restaurantName}
          </h3>
          <button onClick={onClose}>
            <X className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>

        <div className="flex gap-2 justify-center">
          {[1, 2, 3, 4, 5].map(n => (
            <button
              key={n}
              onMouseEnter={() => setHovered(n)}
              onMouseLeave={() => setHovered(0)}
              onClick={() => setRating(n)}
            >
              <Star className={`w-9 h-9 transition-colors ${n <= (hovered || rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}`} />
            </button>
          ))}
        </div>

        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder="Tell others about your experience... (optional)"
          rows={3}
          className="w-full p-3 rounded-xl text-sm resize-none"
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-input)',
            color: 'var(--text-primary)',
          }}
        />

        <label className="block text-sm" style={{ color: 'var(--text-secondary)' }}>
          Add food photo
          <input
            type="file"
            accept="image/*"
            className="mt-2 block w-full text-xs"
            onChange={event => {
              const file = event.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => setPhotoUrl(String(reader.result));
              reader.readAsDataURL(file);
            }}
          />
        </label>
        {photoUrl && <img src={photoUrl} alt="Review preview" className="w-full h-32 object-cover rounded-xl" />}

        <button
          onClick={handleSubmit}
          disabled={!rating || loading}
          className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-50 transition-colors"
          style={{ background: 'var(--accent)' }}
        >
          {loading ? 'Submitting...' : 'Submit Review'}
        </button>
      </motion.div>
    </div>
  );
}
