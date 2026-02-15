-- =============================================
-- FIFO INVENTORY MANAGEMENT SYSTEM
-- =============================================

-- 1. Create inventory_batches table for FIFO tracking
CREATE TABLE public.inventory_batches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity_available INTEGER NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
  cost_price NUMERIC NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. Create batch_allocations table to track which batches fulfilled which order items
CREATE TABLE public.batch_allocations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_item_id UUID NOT NULL,
  batch_id UUID NOT NULL REFERENCES public.inventory_batches(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  cost_price_at_time NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_inventory_batches_product_id ON public.inventory_batches(product_id);
CREATE INDEX idx_inventory_batches_created_at ON public.inventory_batches(product_id, created_at);
CREATE INDEX idx_batch_allocations_order_item ON public.batch_allocations(order_item_id);
CREATE INDEX idx_batch_allocations_batch ON public.batch_allocations(batch_id);

-- 3. Enable RLS on new tables
ALTER TABLE public.inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_allocations ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies for inventory_batches (admin only)
CREATE POLICY "Admins can view inventory batches"
ON public.inventory_batches FOR SELECT
USING (is_admin());

CREATE POLICY "Admins can insert inventory batches"
ON public.inventory_batches FOR INSERT
WITH CHECK (is_admin());

CREATE POLICY "Admins can update inventory batches"
ON public.inventory_batches FOR UPDATE
USING (is_admin());

CREATE POLICY "Admins can delete inventory batches"
ON public.inventory_batches FOR DELETE
USING (is_admin());

-- 5. RLS Policies for batch_allocations (admin view, system insert via trigger)
CREATE POLICY "Admins can view batch allocations"
ON public.batch_allocations FOR SELECT
USING (is_admin());

-- 6. Trigger for updated_at on inventory_batches
CREATE TRIGGER update_inventory_batches_updated_at
BEFORE UPDATE ON public.inventory_batches
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- 7. Drop existing stock reduction trigger (we'll replace with FIFO logic)
DROP TRIGGER IF EXISTS reduce_stock_on_order_item ON public.order_items;

-- 8. Create FIFO stock allocation function (concurrency-safe with row locking)
CREATE OR REPLACE FUNCTION public.allocate_fifo_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_batch RECORD;
  v_remaining INTEGER;
  v_to_deduct INTEGER;
  v_product_uuid UUID;
BEGIN
  -- Convert product_id text to UUID
  v_product_uuid := NEW.product_id::UUID;
  v_remaining := NEW.quantity;
  
  -- Lock and iterate through batches in FIFO order (oldest first)
  FOR v_batch IN
    SELECT id, quantity_available, cost_price
    FROM public.inventory_batches
    WHERE product_id = v_product_uuid
      AND quantity_available > 0
    ORDER BY created_at ASC
    FOR UPDATE -- Row-level lock for concurrency safety
  LOOP
    IF v_remaining <= 0 THEN
      EXIT;
    END IF;
    
    -- Calculate how much to deduct from this batch
    v_to_deduct := LEAST(v_batch.quantity_available, v_remaining);
    
    -- Deduct from batch
    UPDATE public.inventory_batches
    SET quantity_available = quantity_available - v_to_deduct
    WHERE id = v_batch.id;
    
    -- Record the allocation
    INSERT INTO public.batch_allocations (order_item_id, batch_id, quantity, cost_price_at_time)
    VALUES (NEW.id, v_batch.id, v_to_deduct, v_batch.cost_price);
    
    v_remaining := v_remaining - v_to_deduct;
  END LOOP;
  
  -- Update the product's total stock (denormalized for UI display)
  UPDATE public.products
  SET stock = GREATEST(0, stock - NEW.quantity)
  WHERE id = v_product_uuid;
  
  RETURN NEW;
END;
$function$;

-- 9. Create trigger for FIFO allocation on order item insert
CREATE TRIGGER allocate_fifo_on_order_item
AFTER INSERT ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.allocate_fifo_stock();

-- 10. Update the cancellation restoration to use FIFO batch allocations
CREATE OR REPLACE FUNCTION public.restore_product_stock_on_cancel()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_allocation RECORD;
BEGIN
  -- Only restore stock if status changed TO 'cancelled'
  IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    -- Restore stock to original batches using allocations
    FOR v_allocation IN
      SELECT ba.batch_id, ba.quantity
      FROM public.batch_allocations ba
      JOIN public.order_items oi ON oi.id = ba.order_item_id
      WHERE oi.order_id = NEW.id
    LOOP
      UPDATE public.inventory_batches
      SET quantity_available = quantity_available + v_allocation.quantity
      WHERE id = v_allocation.batch_id;
    END LOOP;
    
    -- Also restore denormalized product stock
    UPDATE public.products p
    SET stock = stock + oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = NEW.id
      AND p.id::text = oi.product_id;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- 11. Function to sync product stock with batch totals (utility for data integrity)
CREATE OR REPLACE FUNCTION public.sync_product_stock_from_batches(p_product_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_total_stock INTEGER;
BEGIN
  SELECT COALESCE(SUM(quantity_available), 0) INTO v_total_stock
  FROM public.inventory_batches
  WHERE product_id = p_product_id;
  
  UPDATE public.products
  SET stock = v_total_stock
  WHERE id = p_product_id;
  
  RETURN v_total_stock;
END;
$function$;

-- 12. Function to add inventory batch (for admin use)
CREATE OR REPLACE FUNCTION public.add_inventory_batch(
  p_product_id UUID,
  p_quantity INTEGER,
  p_cost_price NUMERIC
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_batch_id UUID;
BEGIN
  -- Insert new batch
  INSERT INTO public.inventory_batches (product_id, quantity_available, cost_price)
  VALUES (p_product_id, p_quantity, p_cost_price)
  RETURNING id INTO v_batch_id;
  
  -- Update product stock
  UPDATE public.products
  SET stock = stock + p_quantity
  WHERE id = p_product_id;
  
  RETURN v_batch_id;
END;
$function$;

-- 13. Function to calculate COGS for an order (FIFO-based)
CREATE OR REPLACE FUNCTION public.calculate_order_cogs(p_order_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_cogs NUMERIC;
BEGIN
  SELECT COALESCE(SUM(ba.quantity * ba.cost_price_at_time), 0) INTO v_cogs
  FROM public.batch_allocations ba
  JOIN public.order_items oi ON oi.id = ba.order_item_id
  WHERE oi.order_id = p_order_id;
  
  RETURN v_cogs;
END;
$function$;

-- 14. Function to calculate total inventory value (FIFO-based)
CREATE OR REPLACE FUNCTION public.calculate_inventory_value()
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_value NUMERIC;
BEGIN
  SELECT COALESCE(SUM(quantity_available * cost_price), 0) INTO v_value
  FROM public.inventory_batches
  WHERE quantity_available > 0;
  
  RETURN v_value;
END;
$function$;

-- 15. Migrate existing product stock to initial batches
-- Create a batch for each product with existing stock (cost_price defaults to 0 for legacy data)
INSERT INTO public.inventory_batches (product_id, quantity_available, cost_price, created_at)
SELECT id, stock, COALESCE(original_price, price * 0.7, 0), created_at
FROM public.products
WHERE stock > 0;