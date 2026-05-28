import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const CATEGORIES = [
  { label: 'Biryani',      img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=220&q=80',  q: 'Biryani'      },
  { label: 'Pizza',        img: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=220&q=80',  q: 'Pizza'        },
  { label: 'Burger',       img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=220&q=80',  q: 'Burger'       },
  { label: 'Chinese',      img: 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=220&q=80',  q: 'Chinese'      },
  { label: 'South Indian', img: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=220&q=80',  q: 'South Indian' },
  { label: 'Desserts',     img: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=220&q=80',  q: 'Desserts'     },
  { label: 'Cafe',         img: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=220&q=80',  q: 'Cafe'         },
  { label: 'North Indian', img: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=220&q=80',  q: 'North Indian' },
  { label: 'BBQ',          img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=220&q=80',     q: 'BBQ'          },
  { label: 'Ice Cream',    img: 'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=220&q=80',  q: 'Ice Cream'    },
  { label: 'Pasta',        img: 'https://images.unsplash.com/photo-1551183053-bf91798d792b?w=220&q=80',    q: 'Pasta'        },
  { label: 'Rolls',        img: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=220&q=80', q: 'Rolls'        },
];

const SCROLL_AMOUNT = 320;

export default function FoodCategorySlider() {
  const navigate  = useNavigate();
  const trackRef  = useRef<HTMLDivElement>(null);

  const scroll = (dir: 'left' | 'right') => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir === 'left' ? -SCROLL_AMOUNT : SCROLL_AMOUNT, behavior: 'smooth' });
  };

  const handleClick = (q: string) => {
    navigate(`/restaurants?cuisine=${encodeURIComponent(q)}`);
  };

  return (
    <section className="food-cat-section">
      {/* Header */}
      <div className="food-cat-header">
        <div>
          <p className="food-cat-eyebrow">What are you craving?</p>
          <h2 className="food-cat-title">Browse by <span className="food-cat-accent">Category</span></h2>
        </div>
        <div className="food-cat-arrows">
          <button className="food-cat-arrow-btn" onClick={() => scroll('left')} aria-label="Scroll left">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button className="food-cat-arrow-btn" onClick={() => scroll('right')} aria-label="Scroll right">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Track */}
      <div className="food-cat-track" ref={trackRef}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.label}
            className="food-cat-item"
            onClick={() => handleClick(cat.q)}
            aria-label={`Browse ${cat.label} restaurants`}
          >
            <div className="food-cat-img-wrap">
              <img src={cat.img} alt={cat.label} className="food-cat-img" />
              <div className="food-cat-overlay" />
            </div>
            <span className="food-cat-label">{cat.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
