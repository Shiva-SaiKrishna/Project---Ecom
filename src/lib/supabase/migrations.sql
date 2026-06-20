// src/lib/supabase/migrations.sql
-- ---------------------------------------------------------------
-- Supabase migrations for the invoicing & reporting system
-- ---------------------------------------------------------------
-- 1. orders table
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  total_amount numeric NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone DEFAULT now()
);

-- 2. order_items table
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL,
  product_name text NOT NULL,
  quantity integer NOT NULL,
  price numeric NOT NULL
);

-- 3. (optional) customers table – not required if you store data on orders
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  address text,
  phone text
);

-- Indexes for faster day‑wise queries
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at);
