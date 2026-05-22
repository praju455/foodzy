ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS agent_lat DECIMAL(9,6);
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS agent_lng DECIMAL(9,6);
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS agent_last_updated TIMESTAMP;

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
