import { useMemo, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { useOrderHistory } from '../hooks/useOrders';

type Message = {
  from: 'bot' | 'user';
  text: string;
};

export default function OrderChatbot() {
  const { data: orders = [] } = useOrderHistory();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { from: 'bot', text: 'Hi, I can help with order status, delivery partner, refunds, reorder, reviews, and saved addresses.' },
  ]);

  const latestOrder = orders[0];
  const activeOrder = useMemo(
    () => orders.find(order => !['Delivered', 'Cancelled'].includes(order.status)) || latestOrder,
    [orders, latestOrder]
  );

  const answerFor = (raw: string) => {
    const text = raw.toLowerCase();

    if (!orders.length) return 'You do not have any orders yet. Explore restaurants, add items to cart, and your order history will appear in Profile.';
    if (text.includes('latest') || text.includes('current') || text.includes('status') || text.includes('track')) {
      return activeOrder
        ? `Order #${activeOrder.order_id} from ${activeOrder.restaurant_name} is currently ${activeOrder.status}. You can open Track Order from your profile for live details.`
        : 'I could not find an active order right now.';
    }
    if (text.includes('delivered') || text.includes('history')) {
      const delivered = orders.filter(order => order.status === 'Delivered').length;
      return `You have ${orders.length} order${orders.length === 1 ? '' : 's'} in history, including ${delivered} delivered order${delivered === 1 ? '' : 's'}.`;
    }
    if (text.includes('refund') || text.includes('cancel')) {
      return 'For cancellations or refunds, open the order in Profile and check its payment status. If it is already delivered, contact support with the order number.';
    }
    if (text.includes('again') || text.includes('reorder')) {
      return 'Use Order again on any past order in Profile. I will rebuild the cart with the same restaurant items.';
    }
    if (text.includes('review') || text.includes('rate')) {
      return 'Delivered orders show a Rate order button in Profile. You can add stars and an optional comment for the restaurant.';
    }
    if (text.includes('address')) {
      return 'Saved addresses live in Profile and appear during checkout. You can keep up to five addresses and mark one as default.';
    }

    return latestOrder
      ? `Your most recent order is #${latestOrder.order_id} from ${latestOrder.restaurant_name}, currently ${latestOrder.status}. Try asking "where is my order?" or "order again".`
      : 'Ask me about your latest order, saved addresses, reviews, or reorder.';
  };

  const send = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setMessages(current => [...current, { from: 'user', text: trimmed }, { from: 'bot', text: answerFor(trimmed) }]);
    setInput('');
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full text-white shadow-lg flex items-center justify-center"
        style={{ background: 'var(--accent)', boxShadow: '0 10px 30px var(--accent-shadow)' }}
        title="Order help"
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      {open && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-96 glass-card overflow-hidden">
          <div className="p-4 flex items-center justify-between border-b" style={{ borderColor: 'var(--border-color)' }}>
            <div>
              <p className="font-bold">CraveBite Help</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Order support assistant</p>
            </div>
            <button onClick={() => setOpen(false)}>
              <X className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>
          <div className="h-80 overflow-y-auto p-4 space-y-3">
            {messages.map((message, index) => (
              <div
                key={`${message.from}-${index}`}
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${message.from === 'user' ? 'ml-auto text-white' : ''}`}
                style={{
                  background: message.from === 'user' ? 'var(--accent)' : 'var(--bg-input)',
                  color: message.from === 'user' ? '#fff' : 'var(--text-primary)',
                }}
              >
                {message.text}
              </div>
            ))}
          </div>
          <div className="p-3 border-t flex gap-2" style={{ borderColor: 'var(--border-color)' }}>
            <input
              value={input}
              onChange={event => setInput(event.target.value)}
              onKeyDown={event => { if (event.key === 'Enter') send(); }}
              placeholder="Ask about your order..."
              className="theme-input rounded-xl px-3 py-2 text-sm flex-1"
            />
            <button onClick={send} className="w-10 h-10 rounded-xl text-white flex items-center justify-center" style={{ background: 'var(--accent)' }}>
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
