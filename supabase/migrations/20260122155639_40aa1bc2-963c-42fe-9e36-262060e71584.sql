-- Create function to reduce product stock when order items are inserted
CREATE OR REPLACE FUNCTION public.reduce_product_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Reduce the stock of the product by the quantity ordered
  UPDATE public.products
  SET stock = GREATEST(0, stock - NEW.quantity)
  WHERE id::text = NEW.product_id;
  
  RETURN NEW;
END;
$$;

-- Create trigger to call the function when order items are inserted
CREATE TRIGGER on_order_item_inserted
  AFTER INSERT ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.reduce_product_stock();