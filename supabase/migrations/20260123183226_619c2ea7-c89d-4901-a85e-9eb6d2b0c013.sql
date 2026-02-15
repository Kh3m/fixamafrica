-- Add cost_price column to products table
ALTER TABLE public.products 
ADD COLUMN cost_price numeric NOT NULL DEFAULT 0;

-- Add comment for clarity
COMMENT ON COLUMN public.products.cost_price IS 'The cost price for the product (default for new inventory batches)';