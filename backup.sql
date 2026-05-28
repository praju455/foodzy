--
-- PostgreSQL database dump
--

\restrict fno23OSuaxQKAVf9gMDGQcGNY1ERyIutE68CgRaurxGM4PQkfVjjMLatfpbEhAr

-- Dumped from database version 18.3 (Debian 18.3-1.pgdg12+1)
-- Dumped by pg_dump version 18.4 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: food_delivery_4ecp_user
--

-- *not* creating schema, since initdb creates it


ALTER SCHEMA public OWNER TO food_delivery_4ecp_user;

--
-- Name: order_status; Type: TYPE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TYPE public.order_status AS ENUM (
    'Placed',
    'Confirmed',
    'Preparing',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
);


ALTER TYPE public.order_status OWNER TO food_delivery_4ecp_user;

--
-- Name: payment_method; Type: TYPE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TYPE public.payment_method AS ENUM (
    'UPI',
    'Card',
    'Cash',
    'Wallet'
);


ALTER TYPE public.payment_method OWNER TO food_delivery_4ecp_user;

--
-- Name: payment_status; Type: TYPE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TYPE public.payment_status AS ENUM (
    'Pending',
    'Success',
    'Failed'
);


ALTER TYPE public.payment_status OWNER TO food_delivery_4ecp_user;

--
-- Name: vehicle_type; Type: TYPE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TYPE public.vehicle_type AS ENUM (
    'Bike',
    'Bicycle',
    'Scooter'
);


ALTER TYPE public.vehicle_type OWNER TO food_delivery_4ecp_user;

--
-- Name: assign_delivery(integer); Type: PROCEDURE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE PROCEDURE public.assign_delivery(IN p_order_id integer)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_agent_id INT;
BEGIN
    -- Find an available agent (simple round-robin or random for demo)
    SELECT agent_id INTO v_agent_id
    FROM delivery_agents
    WHERE is_available = TRUE
    ORDER BY RANDOM()
    LIMIT 1;

    IF v_agent_id IS NOT NULL THEN
        -- Assign delivery
        INSERT INTO deliveries (order_id, agent_id, pickup_time)
        VALUES (p_order_id, v_agent_id, CURRENT_TIMESTAMP);

        -- Mark agent as unavailable
        UPDATE delivery_agents
        SET is_available = FALSE
        WHERE agent_id = v_agent_id;
        
        -- Update order status
        UPDATE orders
        SET status = 'Out for Delivery'
        WHERE order_id = p_order_id;
    ELSE
        RAISE EXCEPTION 'No delivery agents available';
    END IF;
END;
$$;


ALTER PROCEDURE public.assign_delivery(IN p_order_id integer) OWNER TO food_delivery_4ecp_user;

--
-- Name: place_order(integer, integer, json, integer); Type: PROCEDURE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE PROCEDURE public.place_order(IN p_user_id integer, IN p_restaurant_id integer, IN p_items json, INOUT p_order_id integer DEFAULT NULL::integer)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_total_amount DECIMAL(10,2) := 0;
    v_item RECORD;
BEGIN
    -- Calculate total amount
    FOR v_item IN SELECT * FROM json_populate_recordset(null::record, p_items) AS (item_id INT, quantity INT, unit_price DECIMAL)
    LOOP
        v_total_amount := v_total_amount + (v_item.quantity * v_item.unit_price);
    END LOOP;

    -- Insert into orders
    INSERT INTO orders (user_id, restaurant_id, total_amount, status)
    VALUES (p_user_id, p_restaurant_id, v_total_amount, 'Placed')
    RETURNING order_id INTO p_order_id;

    -- Insert into order_items
    FOR v_item IN SELECT * FROM json_populate_recordset(null::record, p_items) AS (item_id INT, quantity INT, unit_price DECIMAL)
    LOOP
        INSERT INTO order_items (order_id, item_id, quantity, unit_price)
        VALUES (p_order_id, v_item.item_id, v_item.quantity, v_item.unit_price);
    END LOOP;
    
    -- Insert pending payment
    INSERT INTO payments (order_id, amount, method, status)
    VALUES (p_order_id, v_total_amount, 'Cash', 'Pending');
END;
$$;


ALTER PROCEDURE public.place_order(IN p_user_id integer, IN p_restaurant_id integer, IN p_items json, INOUT p_order_id integer) OWNER TO food_delivery_4ecp_user;

--
-- Name: update_agent_availability(); Type: FUNCTION; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE FUNCTION public.update_agent_availability() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.status = 'Delivered' AND OLD.status != 'Delivered' THEN
        UPDATE delivery_agents
        SET is_available = TRUE
        WHERE agent_id = (SELECT agent_id FROM deliveries WHERE order_id = NEW.order_id);
        
        UPDATE deliveries
        SET delivered_time = CURRENT_TIMESTAMP
        WHERE order_id = NEW.order_id;
    END IF;
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.update_agent_availability() OWNER TO food_delivery_4ecp_user;

--
-- Name: update_restaurant_rating(); Type: FUNCTION; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE FUNCTION public.update_restaurant_rating() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE restaurants
    SET rating = (
        SELECT COALESCE(AVG(rating), 0)
        FROM reviews
        WHERE restaurant_id = NEW.restaurant_id
    )
    WHERE restaurant_id = NEW.restaurant_id;
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.update_restaurant_rating() OWNER TO food_delivery_4ecp_user;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: deliveries; Type: TABLE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TABLE public.deliveries (
    delivery_id integer NOT NULL,
    order_id integer,
    agent_id integer,
    pickup_time timestamp without time zone,
    delivered_time timestamp without time zone,
    distance_km numeric(5,2)
);


ALTER TABLE public.deliveries OWNER TO food_delivery_4ecp_user;

--
-- Name: deliveries_delivery_id_seq; Type: SEQUENCE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE SEQUENCE public.deliveries_delivery_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.deliveries_delivery_id_seq OWNER TO food_delivery_4ecp_user;

--
-- Name: deliveries_delivery_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER SEQUENCE public.deliveries_delivery_id_seq OWNED BY public.deliveries.delivery_id;


--
-- Name: delivery_agents; Type: TABLE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TABLE public.delivery_agents (
    agent_id integer NOT NULL,
    name character varying(255) NOT NULL,
    phone character varying(20),
    vehicle public.vehicle_type,
    is_available boolean DEFAULT true,
    rating numeric(3,2) DEFAULT 0
);


ALTER TABLE public.delivery_agents OWNER TO food_delivery_4ecp_user;

--
-- Name: delivery_agents_agent_id_seq; Type: SEQUENCE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE SEQUENCE public.delivery_agents_agent_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.delivery_agents_agent_id_seq OWNER TO food_delivery_4ecp_user;

--
-- Name: delivery_agents_agent_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER SEQUENCE public.delivery_agents_agent_id_seq OWNED BY public.delivery_agents.agent_id;


--
-- Name: menu_items; Type: TABLE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TABLE public.menu_items (
    item_id integer NOT NULL,
    restaurant_id integer,
    name character varying(255) NOT NULL,
    description text,
    price numeric(10,2) NOT NULL,
    category character varying(100),
    is_veg boolean DEFAULT true,
    is_available boolean DEFAULT true,
    image_url text
);


ALTER TABLE public.menu_items OWNER TO food_delivery_4ecp_user;

--
-- Name: menu_items_item_id_seq; Type: SEQUENCE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE SEQUENCE public.menu_items_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.menu_items_item_id_seq OWNER TO food_delivery_4ecp_user;

--
-- Name: menu_items_item_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER SEQUENCE public.menu_items_item_id_seq OWNED BY public.menu_items.item_id;


--
-- Name: order_items; Type: TABLE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TABLE public.order_items (
    order_item_id integer NOT NULL,
    order_id integer,
    item_id integer,
    quantity integer NOT NULL,
    unit_price numeric(10,2) NOT NULL,
    CONSTRAINT order_items_quantity_check CHECK ((quantity > 0))
);


ALTER TABLE public.order_items OWNER TO food_delivery_4ecp_user;

--
-- Name: order_items_order_item_id_seq; Type: SEQUENCE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE SEQUENCE public.order_items_order_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.order_items_order_item_id_seq OWNER TO food_delivery_4ecp_user;

--
-- Name: order_items_order_item_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER SEQUENCE public.order_items_order_item_id_seq OWNED BY public.order_items.order_item_id;


--
-- Name: orders; Type: TABLE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TABLE public.orders (
    order_id integer NOT NULL,
    user_id integer,
    restaurant_id integer,
    total_amount numeric(10,2) NOT NULL,
    status public.order_status DEFAULT 'Placed'::public.order_status,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.orders OWNER TO food_delivery_4ecp_user;

--
-- Name: payments; Type: TABLE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TABLE public.payments (
    payment_id integer NOT NULL,
    order_id integer,
    amount numeric(10,2) NOT NULL,
    method public.payment_method,
    status public.payment_status DEFAULT 'Pending'::public.payment_status,
    paid_at timestamp without time zone
);


ALTER TABLE public.payments OWNER TO food_delivery_4ecp_user;

--
-- Name: restaurants; Type: TABLE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TABLE public.restaurants (
    restaurant_id integer NOT NULL,
    name character varying(255) NOT NULL,
    cuisine_type character varying(100),
    city character varying(100),
    rating numeric(3,2) DEFAULT 0,
    delivery_time_mins integer,
    is_open boolean DEFAULT true,
    image_url text
);


ALTER TABLE public.restaurants OWNER TO food_delivery_4ecp_user;

--
-- Name: users; Type: TABLE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TABLE public.users (
    user_id integer NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    password character varying(255),
    phone character varying(20),
    address text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    clerk_user_id character varying(255),
    is_admin boolean DEFAULT false
);


ALTER TABLE public.users OWNER TO food_delivery_4ecp_user;

--
-- Name: order_summary_view; Type: VIEW; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE VIEW public.order_summary_view AS
 SELECT o.order_id,
    o.created_at,
    o.total_amount,
    o.status,
    u.name AS user_name,
    u.email AS user_email,
    r.name AS restaurant_name,
    p.method AS payment_method,
    p.status AS payment_status
   FROM (((public.orders o
     JOIN public.users u ON ((o.user_id = u.user_id)))
     JOIN public.restaurants r ON ((o.restaurant_id = r.restaurant_id)))
     LEFT JOIN public.payments p ON ((o.order_id = p.order_id)));


ALTER VIEW public.order_summary_view OWNER TO food_delivery_4ecp_user;

--
-- Name: orders_order_id_seq; Type: SEQUENCE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE SEQUENCE public.orders_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.orders_order_id_seq OWNER TO food_delivery_4ecp_user;

--
-- Name: orders_order_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER SEQUENCE public.orders_order_id_seq OWNED BY public.orders.order_id;


--
-- Name: payments_payment_id_seq; Type: SEQUENCE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE SEQUENCE public.payments_payment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.payments_payment_id_seq OWNER TO food_delivery_4ecp_user;

--
-- Name: payments_payment_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER SEQUENCE public.payments_payment_id_seq OWNED BY public.payments.payment_id;


--
-- Name: popular_items_view; Type: VIEW; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE VIEW public.popular_items_view AS
 SELECT mi.item_id,
    mi.name AS item_name,
    r.name AS restaurant_name,
    mi.price,
    mi.image_url,
    sum(oi.quantity) AS total_sold,
    rank() OVER (ORDER BY (sum(oi.quantity)) DESC) AS rank
   FROM ((public.menu_items mi
     JOIN public.order_items oi ON ((mi.item_id = oi.item_id)))
     JOIN public.restaurants r ON ((mi.restaurant_id = r.restaurant_id)))
  GROUP BY mi.item_id, mi.name, r.name, mi.price, mi.image_url
 LIMIT 10;


ALTER VIEW public.popular_items_view OWNER TO food_delivery_4ecp_user;

--
-- Name: restaurants_restaurant_id_seq; Type: SEQUENCE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE SEQUENCE public.restaurants_restaurant_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.restaurants_restaurant_id_seq OWNER TO food_delivery_4ecp_user;

--
-- Name: restaurants_restaurant_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER SEQUENCE public.restaurants_restaurant_id_seq OWNED BY public.restaurants.restaurant_id;


--
-- Name: reviews; Type: TABLE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TABLE public.reviews (
    review_id integer NOT NULL,
    user_id integer,
    restaurant_id integer,
    rating integer,
    comment text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


ALTER TABLE public.reviews OWNER TO food_delivery_4ecp_user;

--
-- Name: reviews_review_id_seq; Type: SEQUENCE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE SEQUENCE public.reviews_review_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reviews_review_id_seq OWNER TO food_delivery_4ecp_user;

--
-- Name: reviews_review_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER SEQUENCE public.reviews_review_id_seq OWNED BY public.reviews.review_id;


--
-- Name: top_restaurants_view; Type: VIEW; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE VIEW public.top_restaurants_view AS
SELECT
    NULL::integer AS restaurant_id,
    NULL::character varying(255) AS name,
    NULL::character varying(100) AS cuisine_type,
    NULL::numeric(3,2) AS rating,
    NULL::text AS image_url,
    NULL::integer AS delivery_time_mins,
    NULL::bigint AS total_reviews,
    NULL::bigint AS rank;


ALTER VIEW public.top_restaurants_view OWNER TO food_delivery_4ecp_user;

--
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE SEQUENCE public.users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_user_id_seq OWNER TO food_delivery_4ecp_user;

--
-- Name: users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER SEQUENCE public.users_user_id_seq OWNED BY public.users.user_id;


--
-- Name: deliveries delivery_id; Type: DEFAULT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.deliveries ALTER COLUMN delivery_id SET DEFAULT nextval('public.deliveries_delivery_id_seq'::regclass);


--
-- Name: delivery_agents agent_id; Type: DEFAULT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.delivery_agents ALTER COLUMN agent_id SET DEFAULT nextval('public.delivery_agents_agent_id_seq'::regclass);


--
-- Name: menu_items item_id; Type: DEFAULT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.menu_items ALTER COLUMN item_id SET DEFAULT nextval('public.menu_items_item_id_seq'::regclass);


--
-- Name: order_items order_item_id; Type: DEFAULT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.order_items ALTER COLUMN order_item_id SET DEFAULT nextval('public.order_items_order_item_id_seq'::regclass);


--
-- Name: orders order_id; Type: DEFAULT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.orders ALTER COLUMN order_id SET DEFAULT nextval('public.orders_order_id_seq'::regclass);


--
-- Name: payments payment_id; Type: DEFAULT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.payments ALTER COLUMN payment_id SET DEFAULT nextval('public.payments_payment_id_seq'::regclass);


--
-- Name: restaurants restaurant_id; Type: DEFAULT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.restaurants ALTER COLUMN restaurant_id SET DEFAULT nextval('public.restaurants_restaurant_id_seq'::regclass);


--
-- Name: reviews review_id; Type: DEFAULT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.reviews ALTER COLUMN review_id SET DEFAULT nextval('public.reviews_review_id_seq'::regclass);


--
-- Name: users user_id; Type: DEFAULT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.users ALTER COLUMN user_id SET DEFAULT nextval('public.users_user_id_seq'::regclass);


--
-- Data for Name: deliveries; Type: TABLE DATA; Schema: public; Owner: food_delivery_4ecp_user
--

COPY public.deliveries (delivery_id, order_id, agent_id, pickup_time, delivered_time, distance_km) FROM stdin;
1	1	2	2026-05-02 02:03:34.114375	2026-05-02 02:28:34.114375	5.14
2	2	2	2026-05-03 05:52:41.233304	2026-05-03 06:17:41.233304	1.86
3	3	3	2026-05-06 09:52:18.556449	2026-05-06 10:17:18.556449	5.95
4	4	4	2026-05-02 02:18:09.47271	2026-05-02 02:43:09.47271	4.09
5	5	5	2026-05-06 16:18:55.982084	2026-05-06 16:43:55.982084	3.58
6	6	5	2026-05-02 00:51:53.697704	2026-05-02 01:16:53.697704	5.41
7	7	2	2026-05-02 21:49:32.887359	2026-05-02 22:14:32.887359	2.85
8	8	4	2026-05-05 14:46:34.701617	2026-05-05 15:11:34.701617	2.84
9	9	3	2026-05-06 01:30:46.453835	2026-05-06 01:55:46.453835	5.15
10	10	5	2026-05-02 17:43:33.538403	2026-05-02 18:08:33.538403	2.79
11	11	3	2026-05-05 04:05:48.050411	2026-05-05 04:30:48.050411	2.72
12	12	5	2026-05-04 13:22:22.30944	2026-05-04 13:47:22.30944	1.58
13	13	5	2026-05-02 13:08:15.670583	2026-05-02 13:33:15.670583	2.34
14	14	5	2026-05-06 02:12:48.583116	2026-05-06 02:37:48.583116	5.65
15	15	3	2026-05-03 16:27:19.361793	2026-05-03 16:52:19.361793	4.27
16	16	1	2026-05-05 21:09:32.659803	2026-05-05 21:34:32.659803	1.13
17	17	1	2026-05-07 04:26:53.695199	2026-05-07 04:51:53.695199	5.98
18	18	2	2026-05-07 09:00:51.14188	2026-05-07 09:25:51.14188	2.25
19	19	2	2026-05-02 11:11:19.67308	2026-05-02 11:36:19.67308	1.37
20	20	5	2026-05-03 05:17:42.307713	2026-05-03 05:42:42.307713	4.92
21	21	1	2026-05-22 19:54:13.066115	\N	\N
22	22	3	2026-05-22 20:04:13.500423	\N	\N
23	23	2	2026-05-22 20:04:14.346999	\N	\N
24	24	5	2026-05-22 20:04:14.745886	\N	\N
25	25	4	2026-05-22 20:04:15.377748	\N	\N
\.


--
-- Data for Name: delivery_agents; Type: TABLE DATA; Schema: public; Owner: food_delivery_4ecp_user
--

COPY public.delivery_agents (agent_id, name, phone, vehicle, is_available, rating) FROM stdin;
1	Suresh	8876543210	Bike	f	4.80
3	Mahesh	8876543212	Bike	f	4.90
2	Ramesh	8876543211	Scooter	f	4.50
5	Dinesh	8876543214	Bike	f	4.70
4	Ganesh	8876543213	Bicycle	f	4.20
\.


--
-- Data for Name: menu_items; Type: TABLE DATA; Schema: public; Owner: food_delivery_4ecp_user
--

COPY public.menu_items (item_id, restaurant_id, name, description, price, category, is_veg, is_available, image_url) FROM stdin;
1	1	Whopper	Signature flame-grilled beef patty	199.00	Mains	f	t	https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80
2	1	Veggie Burger	Crispy veg patty with fresh lettuce	149.00	Mains	t	t	https://images.unsplash.com/photo-1520072959219-c595dc870360?w=500&q=80
3	1	French Fries (Large)	Crispy golden fries	129.00	Starters	t	t	https://images.unsplash.com/photo-1576107232684-1279f3908594?w=500&q=80
4	1	Chicken Nuggets (6pc)	Crispy chicken nuggets	149.00	Starters	f	t	https://images.unsplash.com/photo-1562967914-608f82629710?w=500&q=80
5	1	Onion Rings	Crispy batter-fried onion rings	119.00	Starters	t	t	https://images.unsplash.com/photo-1639024471283-03518883512d?w=500&q=80
6	1	Coke	Refreshing cola	79.00	Drinks	t	t	https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&q=80
7	1	Chocolate Shake	Thick chocolate milkshake	159.00	Drinks	t	t	https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80
8	1	Brownie	Warm chocolate brownie	99.00	Desserts	t	t	https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&q=80
9	2	Margherita Pizza	Classic cheese and tomato	249.00	Mains	t	t	https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&q=80
10	2	Pepperoni Pizza	Loaded with pepperoni	399.00	Mains	f	t	https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500&q=80
11	2	Garlic Breadsticks	Freshly baked garlic bread	129.00	Starters	t	t	https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?w=500&q=80
12	2	Stuffed Garlic Bread	Garlic bread stuffed with cheese and jalapenos	169.00	Starters	t	t	https://images.unsplash.com/photo-1619531040576-68f780072bba?w=500&q=80
13	2	Choco Lava Cake	Gooey chocolate cake	109.00	Desserts	t	t	https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=500&q=80
14	2	Pasta Italiano White	Penne pasta in white sauce	189.00	Mains	t	t	https://images.unsplash.com/photo-1621996311239-50ebae68d2f5?w=500&q=80
15	2	Chicken Wings	Spicy baked chicken wings	199.00	Starters	f	t	https://images.unsplash.com/photo-1524114664604-cd8133cd67ad?w=500&q=80
16	2	Pepsi	Refreshing beverage	60.00	Drinks	t	t	https://images.unsplash.com/photo-1556881286-fc6915169721?w=500&q=80
17	3	Chicken Biryani	Aromatic basmati rice with spicy chicken	350.00	Mains	f	t	https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80
18	3	Mutton Biryani	Rich and flavorful mutton biryani	450.00	Mains	f	t	https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=500&q=80
19	3	Paneer Tikka	Grilled cottage cheese blocks	250.00	Starters	t	t	https://images.unsplash.com/photo-1567158780111-e40656a2be29?w=500&q=80
20	3	Chicken Kebab	Deep fried spicy chicken chunks	280.00	Starters	f	t	https://images.unsplash.com/photo-1599487405270-87050a41d9c7?w=500&q=80
21	3	Dal Makhani	Creamy black lentils	220.00	Mains	t	t	https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80
22	3	Butter Naan	Soft Indian bread	50.00	Mains	t	t	https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&q=80
23	3	Sweet Lassi	Traditional yogurt drink	80.00	Drinks	t	t	https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80
24	3	Gulab Jamun	Sweet milk dumplings in syrup	100.00	Desserts	t	t	https://images.unsplash.com/photo-1589115798835-212d1b73e51a?w=500&q=80
25	4	Nachos with Salsa	Crispy nachos loaded with cheese	290.00	Starters	t	t	https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=500&q=80
26	4	Death Wings	Extremely spicy chicken wings	350.00	Starters	f	t	https://images.unsplash.com/photo-1524114664604-cd8133cd67ad?w=500&q=80
27	4	Social Cheese Burger	Signature double patty burger	450.00	Mains	f	t	https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80
28	4	Penne Arrabiata	Spicy tomato pasta	380.00	Mains	t	t	https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=500&q=80
29	4	Fish and Chips	Classic British style fish and chips	420.00	Mains	f	t	https://images.unsplash.com/photo-1590411333795-364219a16f6b?w=500&q=80
30	4	Cold Coffee	Classic cold coffee	180.00	Drinks	t	t	https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80
31	4	Mojito	Minty mocktail	200.00	Drinks	t	t	https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=500&q=80
32	4	Ramesh & Suresh	Deep fried 5 star chocolate	250.00	Desserts	t	t	https://images.unsplash.com/photo-1551024601-bec78aea704b?w=500&q=80
33	5	All American Cheese Burger	Classic beef burger	320.00	Mains	f	t	https://images.unsplash.com/photo-1550547660-d9450f859349?w=500&q=80
34	5	Crispy Veg Burger	Crunchy vegetable patty	250.00	Mains	t	t	https://images.unsplash.com/photo-1520072959219-c595dc870360?w=500&q=80
35	5	Peri Peri Fries	Spicy fries	180.00	Starters	t	t	https://images.unsplash.com/photo-1576107232684-1279f3908594?w=500&q=80
36	5	Mac and Cheese	Creamy macaroni	290.00	Mains	t	t	https://images.unsplash.com/photo-1543339494-b4cd4f7ba686?w=500&q=80
37	5	Ferrero Rocher Shake	Premium chocolate shake	220.00	Drinks	t	t	https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80
38	5	Irish Coffee	Coffee with a hint of irish flavor	190.00	Drinks	t	t	https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=500&q=80
39	5	Mississippi Mud Pie	Dense chocolate cake	210.00	Desserts	t	t	https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&q=80
40	5	Red Velvet Cupcake	Soft red velvet cake	120.00	Desserts	t	t	https://images.unsplash.com/photo-1614707267537-b85aaf00c4b7?w=500&q=80
41	6	Tender Coconut Scoop	Signature tender coconut ice cream	80.00	Desserts	t	t	https://images.unsplash.com/photo-1558500665-27f6b92f750b?w=500&q=80
42	6	Sitaphal Scoop	Fresh custard apple flavor	80.00	Desserts	t	t	https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=500&q=80
43	6	Roasted Almond Scoop	Rich almond ice cream	90.00	Desserts	t	t	https://images.unsplash.com/photo-1563805042-7684c889e1eb?w=500&q=80
44	6	Mango Scoop	Seasonal alphonso mango	90.00	Desserts	t	t	https://images.unsplash.com/photo-1501747315-124a0eaca060?w=500&q=80
45	6	Choco Bite Scoop	Chocolate chips in vanilla	85.00	Desserts	t	t	https://images.unsplash.com/photo-1560008581-09826d1de69e?w=500&q=80
46	6	Coffee Walnut Scoop	Coffee and roasted walnuts	95.00	Desserts	t	t	https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=500&q=80
47	6	Malai Magic Scoop	Traditional milk flavor	75.00	Desserts	t	t	https://images.unsplash.com/photo-1558500665-27f6b92f750b?w=500&q=80
48	6	Kaju Draksh Scoop	Cashew and raisin flavor	85.00	Desserts	t	t	https://images.unsplash.com/photo-1501747315-124a0eaca060?w=500&q=80
49	7	Zinger Burger	Signature chicken zinger	199.00	Mains	f	t	https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80
50	7	Hot Wings (4pc)	Spicy chicken wings	149.00	Starters	f	t	https://images.unsplash.com/photo-1524114664604-cd8133cd67ad?w=500&q=80
51	7	French Fries	Crispy fries	99.00	Starters	t	t	https://images.unsplash.com/photo-1576107232684-1279f3908594?w=500&q=80
52	7	Pepsi	Refreshing beverage	60.00	Drinks	t	t	https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&q=80
53	8	Chicken Dum Biryani	Authentic hyderabadi biryani	320.00	Mains	f	t	https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80
54	8	Mutton Dum Biryani	Special mutton dum biryani	420.00	Mains	f	t	https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=500&q=80
55	8	Chicken 65	Spicy deep fried chicken	250.00	Starters	f	t	https://images.unsplash.com/photo-1599487405270-87050a41d9c7?w=500&q=80
56	8	Double Ka Meetha	Traditional bread pudding	120.00	Desserts	t	t	https://images.unsplash.com/photo-1589115798835-212d1b73e51a?w=500&q=80
57	9	McAloo Tikki	Spiced potato patty burger	89.00	Mains	t	t	https://images.unsplash.com/photo-1520072959219-c595dc870360?w=500&q=80
58	9	McChicken	Classic grilled chicken burger	149.00	Mains	f	t	https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80
59	9	Small Fries	Classic fries	79.00	Starters	t	t	https://images.unsplash.com/photo-1576107232684-1279f3908594?w=500&q=80
60	9	McFlurry Oreo	Creamy oreo ice cream	99.00	Desserts	t	t	https://images.unsplash.com/photo-1560008581-09826d1de69e?w=500&q=80
61	9	Coke	Refreshing cola	60.00	Drinks	t	t	https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&q=80
62	10	Margherita Pizza	Classic tomato and cheese	249.00	Mains	t	t	https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&q=80
63	10	Chicken Supreme	Loaded chicken pizza	399.00	Mains	f	t	https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500&q=80
64	10	Garlic Bread	Toasted garlic bread	129.00	Starters	t	t	https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?w=500&q=80
65	10	Pepsi	Chilled pepsi	60.00	Drinks	t	t	https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&q=80
66	10	Choco Lava Cake	Gooey chocolate cake	109.00	Desserts	t	t	https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=500&q=80
67	11	Veggie Delight Sub	Fresh veggie sub	199.00	Mains	t	t	https://images.unsplash.com/photo-1509722747041-616f39b57569?w=500&q=80
68	11	Chicken Teriyaki Sub	Grilled chicken sub	249.00	Mains	f	t	https://images.unsplash.com/photo-1509722747041-616f39b57569?w=500&q=80
69	11	Chips	Classic chips	79.00	Starters	t	t	https://images.unsplash.com/photo-1576107232684-1279f3908594?w=500&q=80
70	11	Iced Tea	Fresh brewed iced tea	89.00	Drinks	t	t	https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80
71	11	Oatmeal Cookie	Soft oatmeal cookie	59.00	Desserts	t	t	https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&q=80
72	12	Raj Kachori	Crispy puffed shell with fillings	120.00	Starters	t	t	https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=500&q=80
73	12	Dal Makhani	Rich creamy lentils	220.00	Mains	t	t	https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80
74	12	Paneer Tikka	Grilled cottage cheese	250.00	Starters	t	t	https://images.unsplash.com/photo-1567158780111-e40656a2be29?w=500&q=80
75	12	Gulab Jamun	Sweet milk dumplings	80.00	Desserts	t	t	https://images.unsplash.com/photo-1589115798835-212d1b73e51a?w=500&q=80
76	12	Mango Lassi	Sweet yogurt drink	90.00	Drinks	t	t	https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80
77	13	BBQ Chicken Platter	Grilled chicken with sides	599.00	Mains	f	t	https://images.unsplash.com/photo-1544025162-d76694265947?w=500&q=80
78	13	Mutton Seekh Kebab	Minced mutton skewers	450.00	Starters	f	t	https://images.unsplash.com/photo-1599487405270-87050a41d9c7?w=500&q=80
79	13	Veg Platter	Grilled veggies and paneer	399.00	Mains	t	t	https://images.unsplash.com/photo-1567158780111-e40656a2be29?w=500&q=80
80	13	Ice Cream Sundae	Assorted ice cream	150.00	Desserts	t	t	https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=500&q=80
81	13	Virgin Mojito	Refreshing mint drink	149.00	Drinks	t	t	https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=500&q=80
82	14	Chicken Kathi Roll	Chicken wrap	149.00	Mains	f	t	https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80
83	14	Paneer Kathi Roll	Paneer wrap	129.00	Mains	t	t	https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80
84	14	Crunchy Fries	Spicy fries	89.00	Starters	t	t	https://images.unsplash.com/photo-1576107232684-1279f3908594?w=500&q=80
85	14	Watermelon Juice	Fresh juice	99.00	Drinks	t	t	https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&q=80
86	14	Brownie	Chocolate brownie	99.00	Desserts	t	t	https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&q=80
87	15	Veg Momo (8pc)	Steamed veg dumplings	120.00	Mains	t	t	https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=500&q=80
88	15	Chicken Momo (8pc)	Steamed chicken dumplings	149.00	Mains	f	t	https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=500&q=80
89	15	Fried Momo	Crispy fried momos	159.00	Mains	t	t	https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=500&q=80
90	15	Veg Soup	Hot veg soup	89.00	Starters	t	t	https://images.unsplash.com/photo-1547592166-23ac45744acd?w=500&q=80
91	15	Cold Coffee	Creamy cold coffee	99.00	Drinks	t	t	https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80
92	16	Masala Chai	Classic spiced tea	40.00	Drinks	t	t	https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80
93	16	Cutting Chai	Small strong tea	30.00	Drinks	t	t	https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80
94	16	Samosa (2pc)	Crispy potato samosa	60.00	Starters	t	t	https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=500&q=80
95	16	Grilled Sandwich	Veg grilled sandwich	99.00	Mains	t	t	https://images.unsplash.com/photo-1509722747041-616f39b57569?w=500&q=80
96	16	Cold Coffee	Chilled coffee	89.00	Drinks	t	t	https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80
97	17	Caffe Latte	Rich espresso with milk	280.00	Drinks	t	t	https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80
98	17	Frappuccino	Blended iced coffee	320.00	Drinks	t	t	https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&q=80
99	17	Croissant	Buttery flaky croissant	180.00	Starters	t	t	https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=500&q=80
100	17	Blueberry Muffin	Fresh baked muffin	150.00	Desserts	t	t	https://images.unsplash.com/photo-1614707267537-b85aaf00c4b7?w=500&q=80
101	17	Cold Brew	Smooth cold brew coffee	300.00	Drinks	t	t	https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80
102	18	Chicken Dum Biryani	Slow cooked dum biryani	450.00	Mains	f	t	https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80
103	18	Mutton Dum Biryani	Premium mutton biryani	599.00	Mains	f	t	https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=500&q=80
104	18	Paneer Dum Biryani	Cottage cheese biryani	380.00	Mains	t	t	https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80
105	18	Salan Gravy	Spicy curry side	80.00	Starters	t	t	https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80
106	18	Sweet Lassi	Chilled yogurt drink	90.00	Drinks	t	t	https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80
107	19	Chocolate Truffle Cake	Rich chocolate cake	350.00	Desserts	t	t	https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&q=80
108	19	Brownies	Fudgy chocolate brownies	180.00	Desserts	t	t	https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&q=80
109	19	Croissant Sandwich	Flaky croissant sandwich	220.00	Mains	t	t	https://images.unsplash.com/photo-1509722747041-616f39b57569?w=500&q=80
110	19	Cold Coffee	Creamy blended coffee	180.00	Drinks	t	t	https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80
111	19	Lemon Tart	Tangy lemon pastry	160.00	Desserts	t	t	https://images.unsplash.com/photo-1560008581-09826d1de69e?w=500&q=80
112	20	Hakka Noodles	Stir fried veg noodles	199.00	Mains	t	t	https://images.unsplash.com/photo-1563245372-f21724e3856d?w=500&q=80
113	20	Chicken Manchurian	Indo-chinese chicken gravy	299.00	Mains	f	t	https://images.unsplash.com/photo-1562967914-608f82629710?w=500&q=80
114	20	Spring Rolls	Crispy veg spring rolls	149.00	Starters	t	t	https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=500&q=80
115	20	Hot and Sour Soup	Classic chinese soup	139.00	Starters	t	t	https://images.unsplash.com/photo-1547592166-23ac45744acd?w=500&q=80
116	20	Virgin Mojito	Minty refreshing drink	120.00	Drinks	t	t	https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=500&q=80
\.


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: food_delivery_4ecp_user
--

COPY public.order_items (order_item_id, order_id, item_id, quantity, unit_price) FROM stdin;
1	1	46	3	95.00
2	1	48	1	85.00
3	2	10	1	399.00
4	2	14	2	189.00
5	3	48	3	85.00
6	4	15	2	199.00
7	4	16	1	60.00
8	5	23	1	80.00
9	6	11	1	129.00
10	7	6	1	79.00
11	8	31	2	200.00
12	9	4	2	149.00
13	10	22	2	50.00
14	11	11	1	129.00
15	12	23	3	80.00
16	13	39	1	210.00
17	13	35	2	180.00
18	14	28	1	380.00
19	14	31	1	200.00
20	15	31	2	200.00
21	16	30	1	180.00
22	16	26	1	350.00
23	17	7	2	159.00
24	18	41	3	80.00
25	19	15	2	199.00
26	20	15	3	199.00
27	21	49	2	199.00
28	22	53	1	320.00
29	23	53	1	320.00
30	24	53	1	320.00
31	25	53	1	320.00
32	26	49	1	199.00
33	27	53	1	320.00
34	28	53	1	320.00
35	29	50	1	149.00
36	30	65	1	60.00
37	31	65	1	60.00
38	32	65	1	60.00
39	33	65	1	60.00
40	34	65	1	60.00
41	35	65	1	60.00
42	36	49	1	199.00
43	37	73	1	220.00
44	38	75	1	80.00
45	39	49	1	199.00
46	40	25	1	290.00
47	41	72	4	120.00
48	42	73	1	220.00
49	43	73	1	220.00
50	44	73	1	220.00
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: food_delivery_4ecp_user
--

COPY public.orders (order_id, user_id, restaurant_id, total_amount, status, created_at) FROM stdin;
1	8	6	370.00	Delivered	2026-05-02 01:48:34.114375
2	8	2	777.00	Delivered	2026-05-03 05:37:41.233304
3	4	6	255.00	Delivered	2026-05-06 09:37:18.556449
4	5	2	458.00	Delivered	2026-05-02 02:03:09.47271
5	10	3	80.00	Delivered	2026-05-06 16:03:55.982084
6	4	2	129.00	Delivered	2026-05-02 00:36:53.697704
7	9	1	79.00	Delivered	2026-05-02 21:34:32.887359
8	8	4	400.00	Delivered	2026-05-05 14:31:34.701617
9	10	1	298.00	Delivered	2026-05-06 01:15:46.453835
10	2	3	100.00	Delivered	2026-05-02 17:28:33.538403
11	10	2	129.00	Delivered	2026-05-05 03:50:48.050411
12	8	3	240.00	Delivered	2026-05-04 13:07:22.30944
13	1	5	570.00	Delivered	2026-05-02 12:53:15.670583
14	8	4	580.00	Delivered	2026-05-06 01:57:48.583116
15	8	4	400.00	Delivered	2026-05-03 16:12:19.361793
16	9	4	530.00	Delivered	2026-05-05 20:54:32.659803
17	5	1	318.00	Delivered	2026-05-07 04:11:53.695199
18	1	6	240.00	Delivered	2026-05-07 08:45:51.14188
19	1	2	398.00	Delivered	2026-05-02 10:56:19.67308
20	4	2	597.00	Delivered	2026-05-03 05:02:42.307713
21	13	7	398.00	Out for Delivery	2026-05-22 19:54:13.007805
22	13	8	320.00	Out for Delivery	2026-05-22 20:04:13.434281
23	13	8	320.00	Out for Delivery	2026-05-22 20:04:14.344114
24	13	8	320.00	Out for Delivery	2026-05-22 20:04:14.742931
25	13	8	320.00	Out for Delivery	2026-05-22 20:04:15.374388
26	13	7	199.00	Placed	2026-05-22 20:22:22.129322
27	13	8	320.00	Placed	2026-05-22 20:31:16.65947
28	14	8	320.00	Placed	2026-05-22 20:32:17.215215
29	13	7	149.00	Placed	2026-05-22 20:34:31.90241
30	13	10	60.00	Placed	2026-05-22 20:37:54.551361
31	13	10	60.00	Placed	2026-05-22 20:37:55.397086
32	13	10	60.00	Placed	2026-05-22 20:37:55.774509
33	13	10	60.00	Placed	2026-05-22 20:37:56.382818
34	13	10	60.00	Placed	2026-05-22 20:37:56.608091
35	13	10	60.00	Placed	2026-05-22 20:37:56.80861
36	13	7	199.00	Placed	2026-05-23 14:37:35.902981
37	13	12	220.00	Placed	2026-05-27 08:38:51.682209
38	15	12	80.00	Placed	2026-05-27 19:26:41.422823
39	13	7	199.00	Placed	2026-05-27 19:36:59.736892
40	13	4	290.00	Placed	2026-05-28 10:47:46.56785
41	17	12	480.00	Placed	2026-05-28 11:15:47.821472
42	13	12	220.00	Placed	2026-05-28 11:51:04.047068
43	13	12	220.00	Placed	2026-05-28 11:51:05.398189
44	13	12	220.00	Placed	2026-05-28 11:51:05.971472
\.


--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: food_delivery_4ecp_user
--

COPY public.payments (payment_id, order_id, amount, method, status, paid_at) FROM stdin;
1	1	370.00	Wallet	Success	2026-05-02 01:50:34.114375
2	2	777.00	Card	Success	2026-05-03 05:39:41.233304
3	3	255.00	Wallet	Success	2026-05-06 09:39:18.556449
4	4	458.00	Cash	Success	2026-05-02 02:05:09.47271
5	5	80.00	Wallet	Success	2026-05-06 16:05:55.982084
6	6	129.00	Cash	Success	2026-05-02 00:38:53.697704
7	7	79.00	Wallet	Success	2026-05-02 21:36:32.887359
8	8	400.00	Wallet	Success	2026-05-05 14:33:34.701617
9	9	298.00	Card	Success	2026-05-06 01:17:46.453835
10	10	100.00	Wallet	Success	2026-05-02 17:30:33.538403
11	11	129.00	Wallet	Success	2026-05-05 03:52:48.050411
12	12	240.00	Wallet	Success	2026-05-04 13:09:22.30944
13	13	570.00	Wallet	Success	2026-05-02 12:55:15.670583
14	14	580.00	UPI	Success	2026-05-06 01:59:48.583116
15	15	400.00	Cash	Success	2026-05-03 16:14:19.361793
16	16	530.00	Card	Success	2026-05-05 20:56:32.659803
17	17	318.00	Cash	Success	2026-05-07 04:13:53.695199
18	18	240.00	Cash	Success	2026-05-07 08:47:51.14188
19	19	398.00	Wallet	Success	2026-05-02 10:58:19.67308
20	20	597.00	Cash	Success	2026-05-03 05:04:42.307713
21	21	398.00	Cash	Pending	\N
22	22	320.00	Cash	Pending	\N
23	23	320.00	Cash	Pending	\N
24	24	320.00	Cash	Pending	\N
25	25	320.00	Cash	Pending	\N
26	26	199.00	Cash	Pending	\N
27	27	320.00	Cash	Pending	\N
28	28	320.00	Cash	Pending	\N
29	29	149.00	Cash	Pending	\N
30	30	60.00	Cash	Pending	\N
31	31	60.00	Cash	Pending	\N
32	32	60.00	Cash	Pending	\N
33	33	60.00	Cash	Pending	\N
34	34	60.00	Cash	Pending	\N
35	35	60.00	Cash	Pending	\N
36	36	199.00	Cash	Pending	\N
37	37	220.00	Cash	Pending	\N
38	38	80.00	Cash	Pending	\N
39	39	199.00	Cash	Pending	\N
40	40	290.00	Cash	Pending	\N
41	41	480.00	Cash	Pending	\N
42	42	220.00	Cash	Pending	\N
43	43	220.00	Cash	Pending	\N
44	44	220.00	Cash	Pending	\N
\.


--
-- Data for Name: restaurants; Type: TABLE DATA; Schema: public; Owner: food_delivery_4ecp_user
--

COPY public.restaurants (restaurant_id, name, cuisine_type, city, rating, delivery_time_mins, is_open, image_url) FROM stdin;
7	KFC	Fast Food	Bangalore	4.30	25	t	https://images.unsplash.com/photo-1513639776629-7b61b0ac49cb?w=500&q=80
8	Paradise Biryani	Indian	Bangalore	4.50	40	t	https://images.unsplash.com/photo-1633383718081-22ac93e3db65?w=500&q=80
9	McDonald's	Fast Food	Bangalore	4.10	20	t	https://images.unsplash.com/photo-1552895638-f7fe08d2f7d5?w=500&q=80
10	Pizza Hut	Italian	Bangalore	4.00	30	t	https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=500&q=80
11	Subway	Healthy	Bangalore	4.20	20	t	https://images.unsplash.com/photo-1509722747041-616f39b57569?w=500&q=80
12	Haldiram's	Indian	Bangalore	4.40	35	t	https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=500&q=80
13	Barbeque Nation	BBQ	Bangalore	4.70	50	t	https://images.unsplash.com/photo-1544025162-d76694265947?w=500&q=80
14	Fasos	Continental	Bangalore	4.00	25	t	https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=500&q=80
15	Wow Momo	Chinese	Bangalore	4.30	30	t	https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=500&q=80
16	Chai Point	Cafe	Bangalore	4.20	20	t	https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80
17	Starbucks	Cafe	Bangalore	4.50	25	t	https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&q=80
18	Biryani By Kilo	Indian	Bangalore	4.60	45	t	https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80
19	Theobroma	Desserts	Bangalore	4.80	30	t	https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&q=80
20	China Garden	Chinese	Bangalore	4.30	40	t	https://images.unsplash.com/photo-1563245372-f21724e3856d?w=500&q=80
3	Meghana Foods	Indian	Bangalore	4.33	45	t	https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=500&q=80
5	Truffles	Cafe	Bangalore	5.00	35	t	https://images.unsplash.com/photo-1550547660-d9450f859349?w=500&q=80
4	Social	Continental	Bangalore	4.25	40	t	https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=500&q=80
1	Burger King	Fast Food	Bangalore	4.50	30	t	https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=500&q=80
6	Natural Ice Cream	Desserts	Bangalore	4.67	20	t	https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=500&q=80
2	Dominos	Italian	Bangalore	4.25	25	t	https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80
\.


--
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: food_delivery_4ecp_user
--

COPY public.reviews (review_id, user_id, restaurant_id, rating, comment, created_at) FROM stdin;
1	8	6	5	Great food!	2026-05-02 03:48:34.114375
2	8	2	5	Great food!	2026-05-03 07:37:41.233304
3	4	6	4	Great food!	2026-05-06 11:37:18.556449
4	5	2	4	Great food!	2026-05-02 04:03:09.47271
5	10	3	4	Great food!	2026-05-06 18:03:55.982084
6	9	1	5	Great food!	2026-05-02 23:34:32.887359
7	8	4	4	Great food!	2026-05-05 16:31:34.701617
8	2	3	5	Great food!	2026-05-02 19:28:33.538403
9	10	2	4	Great food!	2026-05-05 05:50:48.050411
10	8	3	4	Great food!	2026-05-04 15:07:22.30944
11	1	5	5	Great food!	2026-05-02 14:53:15.670583
12	8	4	4	Great food!	2026-05-06 03:57:48.583116
13	8	4	4	Great food!	2026-05-03 18:12:19.361793
14	9	4	5	Great food!	2026-05-05 22:54:32.659803
15	5	1	4	Great food!	2026-05-07 06:11:53.695199
16	1	6	5	Great food!	2026-05-07 10:45:51.14188
17	4	2	4	Great food!	2026-05-03 07:02:42.307713
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: food_delivery_4ecp_user
--

COPY public.users (user_id, name, email, password, phone, address, created_at, clerk_user_id, is_admin) FROM stdin;
1	Rahul Sharma	rahul@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543210	123, 1st Main, Indiranagar, Bangalore	2026-05-07 22:17:55.515436	\N	f
2	Priya Singh	priya@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543211	45, 2nd Cross, Koramangala, Bangalore	2026-05-07 22:17:55.515436	\N	f
3	Amit Kumar	amit@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543212	789, 3rd Block, Jayanagar, Bangalore	2026-05-07 22:17:55.515436	\N	f
4	Sneha Reddy	sneha@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543213	12, 4th Phase, JP Nagar, Bangalore	2026-05-07 22:17:55.515436	\N	f
5	Vikram Patel	vikram@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543214	34, 5th Main, HSR Layout, Bangalore	2026-05-07 22:17:55.515436	\N	f
6	Pooja Desai	pooja@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543215	56, 6th Cross, BTM Layout, Bangalore	2026-05-07 22:17:55.515436	\N	f
7	Karan Johar	karan@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543216	78, 7th Block, Whitefield, Bangalore	2026-05-07 22:17:55.515436	\N	f
8	Neha Gupta	neha@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543217	90, 8th Main, Marathahalli, Bangalore	2026-05-07 22:17:55.515436	\N	f
9	Rohan Verma	rohan@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543218	11, 9th Cross, Electronic City, Bangalore	2026-05-07 22:17:55.515436	\N	f
10	Anjali Menon	anjali@example.com	$2b$10$ZWIIUdE4I.jvKGVh9SJPo.IrOrORviE8asd9xK8frYun7rtRNCvUu	9876543219	22, 10th Main, Bellandur, Bangalore	2026-05-07 22:17:55.515436	\N	f
11	Rahul	rahul@gmail.com	$2b$10$kDZAAHMqe9BG5hYrMOg46er5S8a3aAKaf0DEsnX1MgihB7Kqg.s8S	76546765465	bgjhgfhjhgfhgfh	2026-05-18 17:52:46.576854	\N	f
12	eryt	24ug1byai375@bmsit.in	$2b$10$tUfqy.eaYbGW.4ZGXy1qBeMJxSO23kUSYjJ/ER9BUrAS.wg4oE3KO	765468765	gfghgfvghg	2026-05-18 17:56:27.478307	\N	f
14	CraveBite User	user_3E5nmUoxavPAoy5tHsrFRbMiZdM@clerk.user	\N	\N	\N	2026-05-22 20:23:41.499082	user_3E5nmUoxavPAoy5tHsrFRbMiZdM	t
15	CraveBite User	user_3EJwQkp6y6K3vlPFlH9VmYOJlxw@clerk.user	\N	\N	\N	2026-05-27 19:26:15.096047	user_3EJwQkp6y6K3vlPFlH9VmYOJlxw	f
16	CraveBite User	user_3EJx3CTS94yQau19XnjAKwfnHnp@clerk.user	\N	\N	\N	2026-05-27 19:31:13.609722	user_3EJx3CTS94yQau19XnjAKwfnHnp	f
13	CraveBite User	user_3E5n88U4xpZ4qBKBrkHB21nWlnr@clerk.user	\N	\N	\N	2026-05-22 19:54:13.000807	user_3E5n88U4xpZ4qBKBrkHB21nWlnr	t
17	CraveBite User	user_3ELnqVi46bUuPaD6FnZ62HBpV8J@clerk.user	\N	\N	\N	2026-05-28 11:15:12.96058	user_3ELnqVi46bUuPaD6FnZ62HBpV8J	f
\.


--
-- Name: deliveries_delivery_id_seq; Type: SEQUENCE SET; Schema: public; Owner: food_delivery_4ecp_user
--

SELECT pg_catalog.setval('public.deliveries_delivery_id_seq', 25, true);


--
-- Name: delivery_agents_agent_id_seq; Type: SEQUENCE SET; Schema: public; Owner: food_delivery_4ecp_user
--

SELECT pg_catalog.setval('public.delivery_agents_agent_id_seq', 5, true);


--
-- Name: menu_items_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: food_delivery_4ecp_user
--

SELECT pg_catalog.setval('public.menu_items_item_id_seq', 116, true);


--
-- Name: order_items_order_item_id_seq; Type: SEQUENCE SET; Schema: public; Owner: food_delivery_4ecp_user
--

SELECT pg_catalog.setval('public.order_items_order_item_id_seq', 50, true);


--
-- Name: orders_order_id_seq; Type: SEQUENCE SET; Schema: public; Owner: food_delivery_4ecp_user
--

SELECT pg_catalog.setval('public.orders_order_id_seq', 44, true);


--
-- Name: payments_payment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: food_delivery_4ecp_user
--

SELECT pg_catalog.setval('public.payments_payment_id_seq', 44, true);


--
-- Name: restaurants_restaurant_id_seq; Type: SEQUENCE SET; Schema: public; Owner: food_delivery_4ecp_user
--

SELECT pg_catalog.setval('public.restaurants_restaurant_id_seq', 20, true);


--
-- Name: reviews_review_id_seq; Type: SEQUENCE SET; Schema: public; Owner: food_delivery_4ecp_user
--

SELECT pg_catalog.setval('public.reviews_review_id_seq', 17, true);


--
-- Name: users_user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: food_delivery_4ecp_user
--

SELECT pg_catalog.setval('public.users_user_id_seq', 17, true);


--
-- Name: deliveries deliveries_order_id_key; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.deliveries
    ADD CONSTRAINT deliveries_order_id_key UNIQUE (order_id);


--
-- Name: deliveries deliveries_pkey; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.deliveries
    ADD CONSTRAINT deliveries_pkey PRIMARY KEY (delivery_id);


--
-- Name: delivery_agents delivery_agents_pkey; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.delivery_agents
    ADD CONSTRAINT delivery_agents_pkey PRIMARY KEY (agent_id);


--
-- Name: menu_items menu_items_pkey; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.menu_items
    ADD CONSTRAINT menu_items_pkey PRIMARY KEY (item_id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (order_item_id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (order_id);


--
-- Name: payments payments_order_id_key; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_order_id_key UNIQUE (order_id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (payment_id);


--
-- Name: restaurants restaurants_pkey; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.restaurants
    ADD CONSTRAINT restaurants_pkey PRIMARY KEY (restaurant_id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (review_id);


--
-- Name: users users_clerk_user_id_key; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_clerk_user_id_key UNIQUE (clerk_user_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- Name: idx_menu_items_restaurant_id; Type: INDEX; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE INDEX idx_menu_items_restaurant_id ON public.menu_items USING btree (restaurant_id);


--
-- Name: idx_orders_status; Type: INDEX; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE INDEX idx_orders_status ON public.orders USING btree (status);


--
-- Name: idx_orders_user_id; Type: INDEX; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE INDEX idx_orders_user_id ON public.orders USING btree (user_id);


--
-- Name: top_restaurants_view _RETURN; Type: RULE; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE OR REPLACE VIEW public.top_restaurants_view AS
 SELECT r.restaurant_id,
    r.name,
    r.cuisine_type,
    r.rating,
    r.image_url,
    r.delivery_time_mins,
    count(rev.review_id) AS total_reviews,
    rank() OVER (ORDER BY r.rating DESC, (count(rev.review_id)) DESC) AS rank
   FROM (public.restaurants r
     LEFT JOIN public.reviews rev ON ((r.restaurant_id = rev.restaurant_id)))
  GROUP BY r.restaurant_id
  ORDER BY (rank() OVER (ORDER BY r.rating DESC, (count(rev.review_id)) DESC));


--
-- Name: orders after_order_delivered; Type: TRIGGER; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TRIGGER after_order_delivered AFTER UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.update_agent_availability();


--
-- Name: reviews after_review_insert; Type: TRIGGER; Schema: public; Owner: food_delivery_4ecp_user
--

CREATE TRIGGER after_review_insert AFTER INSERT ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.update_restaurant_rating();


--
-- Name: deliveries deliveries_agent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.deliveries
    ADD CONSTRAINT deliveries_agent_id_fkey FOREIGN KEY (agent_id) REFERENCES public.delivery_agents(agent_id) ON DELETE SET NULL;


--
-- Name: deliveries deliveries_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.deliveries
    ADD CONSTRAINT deliveries_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id) ON DELETE CASCADE;


--
-- Name: menu_items menu_items_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.menu_items
    ADD CONSTRAINT menu_items_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(restaurant_id) ON DELETE CASCADE;


--
-- Name: order_items order_items_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.menu_items(item_id) ON DELETE CASCADE;


--
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id) ON DELETE CASCADE;


--
-- Name: orders orders_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(restaurant_id) ON DELETE CASCADE;


--
-- Name: orders orders_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: payments payments_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id) ON DELETE CASCADE;


--
-- Name: reviews reviews_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(restaurant_id) ON DELETE CASCADE;


--
-- Name: reviews reviews_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: food_delivery_4ecp_user
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: -; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT ALL ON SEQUENCES TO food_delivery_4ecp_user;


--
-- Name: DEFAULT PRIVILEGES FOR TYPES; Type: DEFAULT ACL; Schema: -; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT ALL ON TYPES TO food_delivery_4ecp_user;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: -; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT ALL ON FUNCTIONS TO food_delivery_4ecp_user;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: -; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT ALL ON TABLES TO food_delivery_4ecp_user;


--
-- PostgreSQL database dump complete
--

\unrestrict fno23OSuaxQKAVf9gMDGQcGNY1ERyIutE68CgRaurxGM4PQkfVjjMLatfpbEhAr

