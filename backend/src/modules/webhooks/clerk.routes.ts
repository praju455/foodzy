import { Router, Request, Response } from 'express';
import { Webhook } from 'svix';
import bodyParser from 'body-parser';
import { pool } from '../../config/db';

const router = Router();

// Clerk webhook requires raw body for verification
router.post('/clerk', bodyParser.raw({ type: 'application/json' }), async (req: Request, res: Response) => {
  const SIGNING_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!SIGNING_SECRET) {
    console.error('Error: Please add CLERK_WEBHOOK_SECRET from Clerk Dashboard to .env');
    return res.status(500).send('Webhook secret not configured');
  }

  // Get headers and body
  const headers = req.headers;
  const payload = req.body;

  // Get Svix headers for verification
  const svix_id = headers['svix-id'] as string;
  const svix_timestamp = headers['svix-timestamp'] as string;
  const svix_signature = headers['svix-signature'] as string;

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return res.status(400).json({
      success: false,
      message: 'Error: Missing svix headers',
    });
  }

  // Create new Svix instance with secret
  const wh = new Webhook(SIGNING_SECRET);

  let evt: any;
  try {
    evt = wh.verify(payload, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    });
  } catch (err: any) {
    console.error('Error: Could not verify webhook:', err.message);
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  const { id } = evt.data;
  const eventType = evt.type;

  if (eventType === 'user.created') {
    const { first_name, last_name, email_addresses } = evt.data;
    const name = `${first_name || ''} ${last_name || ''}`.trim() || 'No Name';
    const email = email_addresses && email_addresses.length > 0 ? email_addresses[0].email_address : `user_${id}@example.com`;
    
    try {
        await pool.query(
            'INSERT INTO users (clerk_user_id, name, email) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING',
            [id, name, email]
        );
        console.log(`User ${id} inserted into database`);
    } catch (dbErr) {
        console.error('Database error on user insert:', dbErr);
        return res.status(500).json({ success: false, message: 'Database error' });
    }
  }

  return res.status(200).json({
    success: true,
    message: 'Webhook received',
  });
});

export default router;
