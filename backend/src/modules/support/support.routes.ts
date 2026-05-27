import { Router, Request, Response } from 'express';
import { pool } from '../../config/db';
import { env } from '../../config/env';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

const SYSTEM_PROMPT = `You are CraveBite Assistant, the friendly and efficient customer support AI for CraveBite, a food delivery service in Bangalore.
Resolve customer issues quickly, empathetically, and accurately. Keep replies short by default.
Never claim you can do something you cannot do. If an action is needed, return JSON only in this shape:
{"action":"ACTION_NAME","params":{},"message":"friendly customer-facing reply"}
Available actions: CANCEL_ORDER, REQUEST_REFUND, APPLY_WALLET_CREDIT, ESCALATE_TO_AGENT, SHOW_ORDER_DETAILS, REORDER.
Rules: Placed orders can be cancelled. Confirmed/Preparing cannot be cancelled, offer Rs. 50 wallet credit. Out for Delivery cannot be cancelled. Delivered refund requests need wrong/missing/quality reason. Payment debited but no order, safety complaints, personal-data mixups, or request for human must escalate high urgency.`;

async function buildContext(userId: number) {
  const user = await pool.query('SELECT user_id, name, email FROM users WHERE user_id = $1', [userId]);
  const active = await pool.query(`
    SELECT o.*, r.name as restaurant_name, p.method as payment_method, p.status as payment_status,
      a.name as agent_name, a.phone as agent_phone
    FROM orders o
    JOIN restaurants r ON o.restaurant_id = r.restaurant_id
    LEFT JOIN payments p ON o.order_id = p.order_id
    LEFT JOIN deliveries d ON o.order_id = d.order_id
    LEFT JOIN delivery_agents a ON d.agent_id = a.agent_id
    WHERE o.user_id = $1
    ORDER BY CASE WHEN o.status IN ('Placed','Confirmed','Preparing','Out for Delivery') THEN 0 ELSE 1 END, o.created_at DESC
    LIMIT 1
  `, [userId]);
  const history = await pool.query(`
    SELECT o.order_id, r.name as restaurant, o.total_amount, o.status, o.created_at
    FROM orders o JOIN restaurants r ON o.restaurant_id = r.restaurant_id
    WHERE o.user_id = $1
    ORDER BY o.created_at DESC
    LIMIT 3
  `, [userId]);
  const wallet = await pool.query('SELECT balance FROM wallets WHERE user_id = $1', [userId]);

  return JSON.stringify({
    customer: user.rows[0],
    active_order: active.rows[0] || null,
    order_history: history.rows,
    wallet_balance: wallet.rows[0]?.balance || 0,
  }, null, 2);
}

function fallbackReply(message: string) {
  const text = message.toLowerCase();
  if (text.includes('human') || text.includes('agent') || text.includes('supervisor')) {
    return JSON.stringify({
      action: 'ESCALATE_TO_AGENT',
      params: { summary: message, urgency: 'high' },
      message: "I'll connect you with our support team. I've marked this as urgent so they can pick it up quickly.",
    });
  }
  if (text.includes('refund') || text.includes('missing') || text.includes('wrong')) {
    return "Tell me which item was missing or wrong and whether you can share a photo. I can raise a refund request for the affected items.";
  }
  if (text.includes('cancel')) return "I can help with cancellation. If the order is still Placed, it can be cancelled; if cooking has started, I can offer wallet credit instead.";
  if (text.includes('where') || text.includes('track') || text.includes('late')) return "Open the live tracking map from your order page. If the delivery partner has not moved for 10 minutes, I can escalate it.";
  return "I can help with tracking, cancellation, refunds, missing items, payment issues, reorder, and live support handoff.";
}

async function callGrok(system: string, context: string, messages: any[]) {
  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.GROK_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.GROK_MODEL,
      messages: [
        { role: 'system', content: `${system}\n\nSession context:\n${context}` },
        ...messages,
      ],
      temperature: 0.2,
      max_tokens: 700,
    }),
  });
  if (!response.ok) throw new Error(`Grok request failed: ${response.status}`);
  const data: any = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callGemini(system: string, context: string, messages: any[]) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': env.GEMINI_API_KEY || '',
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `${system}\n\nSession context:\n${context}` }] },
      contents: messages.map((msg: any) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      })),
      generationConfig: { temperature: 0.2, maxOutputTokens: 700 },
    }),
  });
  if (!response.ok) throw new Error(`Gemini request failed: ${response.status}`);
  const data: any = await response.json();
  return data.candidates?.[0]?.content?.parts?.map((part: any) => part.text).join('') || '';
}

async function executeAction(userId: number, action: string, params: any) {
  if (action === 'REQUEST_REFUND') {
    await pool.query(
      `INSERT INTO refund_requests (order_id, user_id, reason, items_affected, amount)
       VALUES ($1, $2, $3, $4, $5)`,
      [params.order_id || null, userId, params.reason || 'Customer care request', params.items_affected || null, params.amount || 0]
    );
  }
  if (action === 'APPLY_WALLET_CREDIT') {
    await pool.query(
      `INSERT INTO wallets (user_id, balance) VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE SET balance = wallets.balance + EXCLUDED.balance, updated_at = NOW()`,
      [userId, params.amount || 0]
    );
    await pool.query(
      'INSERT INTO wallet_transactions (user_id, amount, type, reason) VALUES ($1, $2, $3, $4)',
      [userId, params.amount || 0, 'credit', params.reason || 'Customer care credit']
    );
  }
  if (action === 'ESCALATE_TO_AGENT') {
    await pool.query(
      `INSERT INTO support_tickets (user_id, order_id, summary, urgency)
       VALUES ($1, $2, $3, $4)`,
      [userId, params.order_id || null, params.summary || 'Customer care escalation', params.urgency || 'low']
    );
  }
}

router.post('/chat', asyncHandler(async (req: Request, res: Response) => {
  const { message, history = [] } = req.body;
  const context = await buildContext(req.user.user_id);
  const provider = env.GROK_API_KEY ? 'grok' : env.GEMINI_API_KEY ? 'gemini' : 'fallback';
  const messages = [...history, { role: 'user', content: message }].slice(-12);

  await pool.query(
    'INSERT INTO chatbot_messages (user_id, role, content) VALUES ($1, $2, $3)',
    [req.user.user_id, 'user', message]
  );

  let raw = '';
  try {
    raw = provider === 'grok'
      ? await callGrok(SYSTEM_PROMPT, context, messages)
      : provider === 'gemini'
        ? await callGemini(SYSTEM_PROMPT, context, messages)
        : fallbackReply(message);
  } catch (error) {
    raw = fallbackReply(message);
  }

  let payload: any = { message: raw, provider };
  const jsonMatch = raw.match(/\{[\s\S]*"action"[\s\S]*\}/);
  if (jsonMatch) {
    try {
      payload = { ...JSON.parse(jsonMatch[0]), provider };
      await executeAction(req.user.user_id, payload.action, payload.params || {});
    } catch {
      payload = { message: raw, provider };
    }
  }

  await pool.query(
    'INSERT INTO chatbot_messages (user_id, role, content, action) VALUES ($1, $2, $3, $4)',
    [req.user.user_id, 'assistant', payload.message, payload.action || null]
  );

  res.json(new ApiResponse(200, payload));
}));

router.post('/refunds', asyncHandler(async (req: Request, res: Response) => {
  const { order_id, reason, items_affected, amount } = req.body;
  const result = await pool.query(
    `INSERT INTO refund_requests (order_id, user_id, reason, items_affected, amount)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [order_id, req.user.user_id, reason, items_affected || null, amount || 0]
  );
  res.status(201).json(new ApiResponse(201, result.rows[0], 'Refund request created'));
}));

router.get('/wallet', asyncHandler(async (req: Request, res: Response) => {
  const wallet = await pool.query(
    `INSERT INTO wallets (user_id, balance) VALUES ($1, 0)
     ON CONFLICT (user_id) DO UPDATE SET updated_at = wallets.updated_at
     RETURNING *`,
    [req.user.user_id]
  );
  const transactions = await pool.query(
    'SELECT * FROM wallet_transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20',
    [req.user.user_id]
  );
  res.json(new ApiResponse(200, { wallet: wallet.rows[0], transactions: transactions.rows }));
}));

export default router;
