import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Clock, MessageCircle, PackageCheck, RefreshCw, Send, X } from 'lucide-react';
import { useOrderHistory } from '../hooks/useOrders';
import { sendSupportChat } from '../api/support.api';

type Message = {
  from: 'bot' | 'user';
  text: string;
  actions?: Array<{ label: string; to?: string; prompt?: string }>;
};

const QUICK_REPLIES = [
  'Where is my order?',
  'Why is it late?',
  'Cancel my order',
  'Refund status',
  'Missing item',
  'Order again',
];

const STATUS_COPY: Record<string, { eta: string; detail: string }> = {
  Placed: {
    eta: '35-45 mins',
    detail: 'The restaurant has received your order. Confirmation usually happens in a few minutes.',
  },
  Confirmed: {
    eta: '30-40 mins',
    detail: 'Your order is confirmed and will move to preparation shortly.',
  },
  Preparing: {
    eta: '20-30 mins',
    detail: 'The kitchen is preparing your food. I will suggest tracking once the delivery partner picks it up.',
  },
  'Out for Delivery': {
    eta: '10-20 mins',
    detail: 'Your delivery partner is on the way. Live map tracking is available now.',
  },
  Delivered: {
    eta: 'Delivered',
    detail: 'This order is marked delivered. You can rate it, report an issue, or reorder it from Profile.',
  },
  Cancelled: {
    eta: 'Cancelled',
    detail: 'This order was cancelled. If money was deducted, refund status depends on the payment method.',
  },
};

export default function OrderChatbot() {
  const navigate = useNavigate();
  const { data: orders = [] } = useOrderHistory();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      from: 'bot',
      text: 'Hi, I am CraveBite Assist. Ask me about live tracking, ETA, late orders, refunds, missing items, ratings, saved addresses, or reordering.',
      actions: QUICK_REPLIES.slice(0, 3).map(prompt => ({ label: prompt, prompt })),
    },
  ]);

  const latestOrder = orders[0];
  const activeOrder = useMemo(
    () => orders.find(order => !['Delivered', 'Cancelled'].includes(order.status)) || latestOrder,
    [orders, latestOrder]
  );

  const findMentionedOrder = (raw: string) => {
    const match = raw.match(/#?\b(\d{1,8})\b/);
    if (!match) return activeOrder;
    return orders.find(order => String(order.order_id) === match[1]) || activeOrder;
  };

  const money = (value?: string) => `₹${Number(value || 0).toFixed(2)}`;

  const answerFor = (raw: string): Message => {
    const text = raw.toLowerCase();
    const order = findMentionedOrder(raw);

    if (!orders.length) {
      return {
        from: 'bot',
        text: 'I do not see any orders yet. Once you place an order, I can track ETA, delivery status, refunds, reorder, and food issues here.',
        actions: [{ label: 'Explore restaurants', to: '/restaurants' }],
      };
    }

    if (text.includes('where') || text.includes('track') || text.includes('status') || text.includes('eta') || text.includes('food')) {
      const copy = STATUS_COPY[order.status] || STATUS_COPY.Placed;
      return {
        from: 'bot',
        text: `Order #${order.order_id} from ${order.restaurant_name} is ${order.status}.\nETA: ${copy.eta}\n${copy.detail}`,
        actions: order.status === 'Out for Delivery'
          ? [{ label: 'Open live map', to: `/track/${order.order_id}` }, { label: 'View order history', to: '/profile' }]
          : [{ label: 'View order history', to: '/profile' }],
      };
    }

    if (text.includes('late') || text.includes('delay') || text.includes('long')) {
      return {
        from: 'bot',
        text: order.status === 'Out for Delivery'
          ? `Order #${order.order_id} is already out for delivery. Please check the live map first. If the partner is stuck for more than 10 minutes, contact support with this order number.`
          : `Order #${order.order_id} is ${order.status}. Delays usually happen when the restaurant is busy or waiting for pickup. I would wait a few minutes, then check Profile for the latest status.`,
        actions: order.status === 'Out for Delivery' ? [{ label: 'Track on map', to: `/track/${order.order_id}` }] : [{ label: 'Open Profile', to: '/profile' }],
      };
    }

    if (text.includes('cancel')) {
      const cancellable = ['Placed', 'Confirmed'].includes(order.status);
      return {
        from: 'bot',
        text: cancellable
          ? `Order #${order.order_id} may still be cancellable because it is ${order.status}. In a production app this would open a cancellation confirmation before changing the order.`
          : `Order #${order.order_id} cannot usually be cancelled after it is ${order.status}. You can still report a problem from Profile.`,
        actions: [{ label: 'Open order', to: '/profile' }, { label: 'Refund status', prompt: 'Refund status' }],
      };
    }

    if (text.includes('refund') || text.includes('money') || text.includes('payment')) {
      return {
        from: 'bot',
        text: `For order #${order.order_id}, payment is ${order.payment_status || 'Pending'} via ${order.payment_method || 'Cash'}.\nIf money was deducted for a cancelled or failed order, UPI/card refunds typically take 2-5 business days. Cash orders do not need a refund.`,
        actions: [{ label: 'View order', to: '/profile' }],
      };
    }

    if (text.includes('missing') || text.includes('wrong') || text.includes('cold') || text.includes('bad') || text.includes('spill')) {
      return {
        from: 'bot',
        text: `Sorry about that. For order #${order.order_id}, please keep the food/package photo ready and mention what went wrong. In this build you can rate the delivered order from Profile; a production support flow would attach the photo and create a ticket.`,
        actions: order.status === 'Delivered'
          ? [{ label: 'Rate order', to: '/profile' }, { label: 'Order again', prompt: 'Order again' }]
          : [{ label: 'Open Profile', to: '/profile' }],
      };
    }

    if (text.includes('again') || text.includes('reorder') || text.includes('same')) {
      return {
        from: 'bot',
        text: `You can reorder from ${order.restaurant_name}. Open Profile and tap "Order again" on order #${order.order_id}; it will refill your cart with the same items.`,
        actions: [{ label: 'Go to Profile', to: '/profile' }],
      };
    }

    if (text.includes('review') || text.includes('rate')) {
      return {
        from: 'bot',
        text: order.status === 'Delivered'
          ? `Order #${order.order_id} is delivered, so you can rate ${order.restaurant_name} from Profile with stars and a comment.`
          : `You can rate the restaurant once the order is delivered. Current status: ${order.status}.`,
        actions: [{ label: 'Open Profile', to: '/profile' }],
      };
    }

    if (text.includes('address') || text.includes('home') || text.includes('work')) {
      return {
        from: 'bot',
        text: 'Saved addresses are in Profile under Addresses. During checkout, Home/Work/Other chips appear so you can select an address quickly.',
        actions: [{ label: 'Manage addresses', to: '/profile' }],
      };
    }

    if (text.includes('offer') || text.includes('coupon') || text.includes('discount')) {
      return {
        from: 'bot',
        text: 'Coupons are not active in this build yet. The current checkout supports saved addresses, payment selection, order placement, tracking, reorder, reviews, and favourites.',
        actions: [{ label: 'Explore restaurants', to: '/restaurants' }],
      };
    }

    const delivered = orders.filter(orderItem => orderItem.status === 'Delivered').length;
    return {
      from: 'bot',
      text: `I can help with orders like Swiggy/Zomato support.\nLatest order: #${latestOrder.order_id} from ${latestOrder.restaurant_name}, ${latestOrder.status}, total ${money(latestOrder.total_amount)}.\nYou have ${orders.length} order${orders.length === 1 ? '' : 's'}, ${delivered} delivered.`,
      actions: QUICK_REPLIES.slice(0, 4).map(prompt => ({ label: prompt, prompt })),
    };
  };

  const sendPrompt = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    const userMessage: Message = { from: 'user', text: trimmed };
    setMessages(current => [...current, userMessage]);
    setInput('');
    setLoading(true);
    try {
      const history = messages.slice(-8).map(message => ({
        role: message.from === 'bot' ? 'assistant' as const : 'user' as const,
        content: message.text,
      }));
      const response = await sendSupportChat(trimmed, history);
      const actionMessage = response.action ? `\n\nAction created: ${response.action}` : '';
      setMessages(current => [...current, {
        from: 'bot',
        text: `${response.message || 'I can help with that.'}${actionMessage}`,
        actions: response.action === 'REORDER'
          ? [{ label: 'Go to Profile', to: '/profile' }]
          : response.action === 'SHOW_ORDER_DETAILS'
            ? [{ label: 'Open Profile', to: '/profile' }]
            : undefined,
      }]);
    } catch {
      setMessages(current => [...current, answerFor(trimmed)]);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = (action: { to?: string; prompt?: string }) => {
    if (action.to) {
      setOpen(false);
      navigate(action.to);
      return;
    }
      if (action.prompt) void sendPrompt(action.prompt);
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
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[420px] glass-card overflow-hidden">
          <div className="p-4 flex items-center justify-between border-b" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full text-white flex items-center justify-center" style={{ background: 'var(--accent)' }}>
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold">CraveBite Assist</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Live order help</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)}>
              <X className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>

          {latestOrder && (
            <div className="px-4 py-3 border-b grid grid-cols-3 gap-2 text-xs" style={{ borderColor: 'var(--border-color)' }}>
              <div className="rounded-xl p-2" style={{ background: 'var(--bg-input)' }}>
                <PackageCheck className="w-4 h-4 mb-1" style={{ color: 'var(--accent)' }} />
                <p className="font-semibold">#{latestOrder.order_id}</p>
                <p style={{ color: 'var(--text-muted)' }}>{latestOrder.status}</p>
              </div>
              <div className="rounded-xl p-2" style={{ background: 'var(--bg-input)' }}>
                <Clock className="w-4 h-4 mb-1" style={{ color: 'var(--accent)' }} />
                <p className="font-semibold">{STATUS_COPY[latestOrder.status]?.eta || '35-45 mins'}</p>
                <p style={{ color: 'var(--text-muted)' }}>ETA</p>
              </div>
              <button
                onClick={() => void handleAction({ prompt: 'Order again' })}
                className="rounded-xl p-2 text-left"
                style={{ background: 'var(--bg-input)' }}
              >
                <RefreshCw className="w-4 h-4 mb-1" style={{ color: 'var(--accent)' }} />
                <p className="font-semibold">Reorder</p>
                <p style={{ color: 'var(--text-muted)' }}>Same food</p>
              </button>
            </div>
          )}

          <div className="h-80 overflow-y-auto p-4 space-y-3">
            {messages.map((message, index) => (
              <div key={`${message.from}-${index}`} className={message.from === 'user' ? 'flex justify-end' : ''}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm whitespace-pre-line ${message.from === 'user' ? 'text-white' : ''}`}
                  style={{
                    background: message.from === 'user' ? 'var(--accent)' : 'var(--bg-input)',
                    color: message.from === 'user' ? '#fff' : 'var(--text-primary)',
                  }}
                >
                  {message.text}
                  {message.actions && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {message.actions.map(action => (
                        <button
                          key={action.label}
                          onClick={() => void handleAction(action)}
                          className="px-2.5 py-1 rounded-full text-xs border"
                          style={{ color: 'var(--accent)', borderColor: 'rgba(217,119,6,0.4)' }}
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="px-3 pb-2 flex gap-2 overflow-x-auto">
            {QUICK_REPLIES.map(prompt => (
              <button
                key={prompt}
                onClick={() => void sendPrompt(prompt)}
                className="px-3 py-1.5 rounded-full text-xs whitespace-nowrap border"
                style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-color)' }}
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="p-3 border-t flex gap-2" style={{ borderColor: 'var(--border-color)' }}>
            <input
              value={input}
              onChange={event => setInput(event.target.value)}
              onKeyDown={event => { if (event.key === 'Enter') void sendPrompt(input); }}
              placeholder="Ask: late, refund, missing item..."
              className="theme-input rounded-xl px-3 py-2 text-sm flex-1"
            />
            <button onClick={() => void sendPrompt(input)} disabled={loading} className="w-10 h-10 rounded-xl text-white flex items-center justify-center disabled:opacity-60" style={{ background: 'var(--accent)' }}>
              {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
