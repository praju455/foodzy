import { useNavigate } from 'react-router-dom';
import { Star, Clock, Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/clerk-react';
import { addFavourite, getFavourites, removeFavourite } from '../api/favourite.api';

export default function RestaurantCard({ restaurant }) {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: favourites = [] } = useQuery({
    queryKey: ['favourites'],
    queryFn: getFavourites,
    enabled: Boolean(isSignedIn),
  });
  const isFavourite = favourites.some(fav => fav.restaurant_id === restaurant.restaurant_id);
  const favouriteMutation = useMutation({
    mutationFn: () => isFavourite ? removeFavourite(restaurant.restaurant_id) : addFavourite(restaurant.restaurant_id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['favourites'] }),
  });

  const handleFavourite = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isSignedIn) return;
    favouriteMutation.mutate();
  };

  return (
    <motion.div 
      whileHover={{ y: -5, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <div 
        onClick={() => navigate(`/restaurant/${restaurant.restaurant_id}`)} 
        className="block h-full cursor-pointer"
      >
        <div className="glass-card h-full overflow-hidden group">
          <div className="relative h-48 overflow-hidden">
            <img 
              src={restaurant.image_url} 
              alt={restaurant.name} 
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
            {!restaurant.is_open && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
                <span className="text-white font-bold text-lg border-2 border-white px-4 py-1 rounded-full">CLOSED</span>
              </div>
            )}
            <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-md px-2 py-1 rounded-lg flex items-center space-x-1 border border-white/10">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              <span className="font-medium text-sm text-white">{Number(restaurant.rating).toFixed(1)}</span>
            </div>
            {isSignedIn && (
              <button
                onClick={handleFavourite}
                disabled={favouriteMutation.isPending}
                title={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
                className="absolute top-4 left-4 w-10 h-10 rounded-full bg-black/55 backdrop-blur-md border border-white/10 flex items-center justify-center transition-transform hover:scale-105"
              >
                <Heart
                  className="w-5 h-5"
                  style={{
                    color: isFavourite ? 'var(--accent)' : '#fff',
                    fill: isFavourite ? 'var(--accent)' : 'transparent',
                  }}
                />
              </button>
            )}
          </div>
          
          <div className="p-5">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-xl font-bold text-white group-hover:text-[#d97706] transition-colors">{restaurant.name}</h3>
            </div>
            
            <p className="text-sm mb-4" style={{color:'var(--text-secondary)'}}>{restaurant.cuisine_type}</p>
            
            <div className="flex items-center text-sm space-x-4" style={{color:'var(--text-secondary)'}}>
              <div className="flex items-center space-x-1 bg-white/5 px-2 py-1 rounded-md border border-white/5">
                <Clock className="w-4 h-4 text-[#d97706]" />
                <span>{restaurant.delivery_time_mins} mins</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
