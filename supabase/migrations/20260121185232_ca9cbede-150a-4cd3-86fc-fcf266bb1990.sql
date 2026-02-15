-- Create store_settings table for admin settings
CREATE TABLE public.store_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name text NOT NULL DEFAULT 'Fixam',
  store_email text,
  store_phone text,
  store_address text,
  logo_url text,
  delivery_fee numeric NOT NULL DEFAULT 2500,
  free_delivery_threshold numeric DEFAULT 50000,
  currency text NOT NULL DEFAULT 'NGN',
  currency_symbol text NOT NULL DEFAULT '₦',
  bank_name text,
  account_number text,
  account_name text,
  notify_new_orders boolean DEFAULT true,
  notify_low_stock boolean DEFAULT true,
  low_stock_threshold integer DEFAULT 10,
  notify_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view store settings"
ON public.store_settings
FOR SELECT
USING (true);

CREATE POLICY "Admins can update store settings"
ON public.store_settings
FOR UPDATE
USING (is_admin());

CREATE POLICY "Admins can insert store settings"
ON public.store_settings
FOR INSERT
WITH CHECK (is_admin());

-- Add updated_at trigger
CREATE TRIGGER update_store_settings_updated_at
BEFORE UPDATE ON public.store_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings
INSERT INTO public.store_settings (store_name, store_email, currency, currency_symbol)
VALUES ('Fixam', 'hello@fixam.ng', 'NGN', '₦');