-- Update RLS policies to allow anonymous/guest users to create orders

-- Drop existing order policies that restrict to authenticated users
DROP POLICY IF EXISTS "Users can create their own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can update their pending orders" ON public.orders;

-- Create new policies that allow any authenticated user (including anonymous) to create orders
CREATE POLICY "Any user can create their own orders" 
ON public.orders 
FOR INSERT 
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Any user can view their own orders" 
ON public.orders 
FOR SELECT 
USING ((user_id = auth.uid()) OR is_admin());

CREATE POLICY "Any user can update their pending orders" 
ON public.orders 
FOR UPDATE 
USING ((user_id = auth.uid()) OR is_admin());

-- Update order_items policy for anonymous users
DROP POLICY IF EXISTS "Users can insert items to their orders" ON public.order_items;
DROP POLICY IF EXISTS "Users can view items in their orders" ON public.order_items;

CREATE POLICY "Any user can insert items to their orders" 
ON public.order_items 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM orders 
  WHERE orders.id = order_items.order_id 
  AND orders.user_id = auth.uid()
));

CREATE POLICY "Any user can view items in their orders" 
ON public.order_items 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM orders 
  WHERE orders.id = order_items.order_id 
  AND (orders.user_id = auth.uid() OR is_admin())
));

-- Allow anonymous users to view products (they should already be able to via 'Anyone can view active products' policy)
-- Allow anonymous users to view categories (already public)
-- Allow anonymous users to view store_settings (already public)