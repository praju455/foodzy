ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS agent_lat DECIMAL(9,6);
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS agent_lng DECIMAL(9,6);
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS agent_last_updated TIMESTAMP;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS photo_url TEXT;

CREATE TABLE IF NOT EXISTS coupons (
    coupon_id SERIAL PRIMARY KEY,
    code VARCHAR(40) UNIQUE NOT NULL,
    description TEXT,
    discount_type VARCHAR(20) DEFAULT 'percent',
    discount_value DECIMAL(10,2) NOT NULL,
    min_order_amount DECIMAL(10,2) DEFAULT 0,
    max_discount DECIMAL(10,2),
    free_delivery BOOLEAN DEFAULT FALSE,
    cashback_amount DECIMAL(10,2) DEFAULT 0,
    target_segment VARCHAR(40) DEFAULT 'all',
    usage_limit INT,
    used_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS coupon_redemptions (
    redemption_id SERIAL PRIMARY KEY,
    coupon_id INT REFERENCES coupons(coupon_id) ON DELETE CASCADE,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    order_id INT REFERENCES orders(order_id) ON DELETE SET NULL,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wallets (
    wallet_id SERIAL PRIMARY KEY,
    user_id INT UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    balance DECIMAL(10,2) DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
    transaction_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    type VARCHAR(20) NOT NULL,
    reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS refund_requests (
    refund_id SERIAL PRIMARY KEY,
    order_id INT REFERENCES orders(order_id) ON DELETE CASCADE,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    items_affected TEXT,
    amount DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'Pending',
    admin_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS support_tickets (
    ticket_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    order_id INT REFERENCES orders(order_id) ON DELETE SET NULL,
    summary TEXT NOT NULL,
    urgency VARCHAR(20) DEFAULT 'low',
    status VARCHAR(20) DEFAULT 'Open',
    csat INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chatbot_messages (
    message_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    order_id INT REFERENCES orders(order_id) ON DELETE SET NULL,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    action VARCHAR(60),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_refund_requests_status ON refund_requests(status);
CREATE INDEX IF NOT EXISTS idx_chatbot_messages_user_id ON chatbot_messages(user_id);

INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, free_delivery, cashback_amount, target_segment, usage_limit, expires_at)
VALUES
  ('WELCOME50', '50% off up to Rs. 100 for new cravings', 'percent', 50, 199, 100, FALSE, 0, 'new', 500, NOW() + INTERVAL '90 days'),
  ('FREESHIP', 'Free delivery on orders above Rs. 249', 'flat', 0, 249, 40, TRUE, 0, 'all', 1000, NOW() + INTERVAL '60 days'),
  ('CASHBACK30', 'Rs. 30 cashback to wallet', 'flat', 0, 299, 0, FALSE, 30, 'all', 1000, NOW() + INTERVAL '60 days')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS user_addresses (
    address_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    label VARCHAR(20) DEFAULT 'Home',
    address_line TEXT NOT NULL,
    lat DECIMAL(9,6),
    lng DECIMAL(9,6),
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_user_addresses_user_id ON user_addresses(user_id);

CREATE TABLE IF NOT EXISTS favourites (
    favourite_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    restaurant_id INT REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, restaurant_id)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'unique_user_restaurant_review'
    ) THEN
        DELETE FROM reviews r
        USING reviews newer
        WHERE r.user_id = newer.user_id
          AND r.restaurant_id = newer.restaurant_id
          AND (
            r.created_at < newer.created_at
            OR (r.created_at = newer.created_at AND r.review_id < newer.review_id)
          );

        ALTER TABLE reviews
        ADD CONSTRAINT unique_user_restaurant_review UNIQUE (user_id, restaurant_id);
    END IF;
END $$;

DROP TRIGGER IF EXISTS after_review_insert ON reviews;
CREATE TRIGGER after_review_insert
AFTER INSERT OR UPDATE ON reviews
FOR EACH ROW
EXECUTE FUNCTION update_restaurant_rating();

DROP VIEW IF EXISTS order_summary_view;
CREATE VIEW order_summary_view AS
SELECT
    o.order_id,
    o.created_at,
    o.total_amount,
    o.status,
    o.restaurant_id,
    u.name AS user_name,
    u.email AS user_email,
    r.name AS restaurant_name,
    p.method AS payment_method,
    p.status AS payment_status
FROM orders o
JOIN users u ON o.user_id = u.user_id
JOIN restaurants r ON o.restaurant_id = r.restaurant_id
LEFT JOIN payments p ON o.order_id = p.order_id;
