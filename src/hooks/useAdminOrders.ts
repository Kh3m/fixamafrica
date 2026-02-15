import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { OrderWithItems } from '@/types/database';
import { useToast } from '@/hooks/use-toast';

export function useAdminOrders() {
  return useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: async () => {
      const { data: orders, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch order items for each order
      const ordersWithItems = await Promise.all(
        (orders || []).map(async (order) => {
          const { data: items } = await supabase
            .from('order_items')
            .select('*')
            .eq('order_id', order.id);

          // Fetch customer profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('user_id', order.user_id)
            .maybeSingle();

          return {
            ...order,
            items: items || [],
            customer: {
              full_name: profile?.full_name || 'Unknown Customer',
              email: '', // We don't have direct access to auth.users
            },
          };
        })
      );

      return ordersWithItems as OrderWithItems[];
    },
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      toast({ title: 'Order status updated' });
    },
    onError: (error) => {
      toast({ title: 'Failed to update order', description: error.message, variant: 'destructive' });
    },
  });
}

export function useUpdatePaymentStatus() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, paymentStatus }: { id: string; paymentStatus: string }) => {
      const { data, error } = await supabase
        .from('orders')
        .update({ payment_status: paymentStatus })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      toast({ title: 'Payment status updated' });
    },
    onError: (error) => {
      toast({ title: 'Failed to update payment status', description: error.message, variant: 'destructive' });
    },
  });
}


export function useDeleteOrder() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (orderId: string) => {
      // First delete order items (they reference the order)
      const { error: itemsError } = await supabase
        .from('order_items')
        .delete()
        .eq('order_id', orderId);

      if (itemsError) throw itemsError;

      // Then delete the order
      const { error: orderError } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderId);

      if (orderError) throw orderError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast({ title: 'Order deleted successfully' });
    },
    onError: (error) => {
      toast({ title: 'Failed to delete order', description: error.message, variant: 'destructive' });
    },
  });
}

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => {
      // Get orders stats
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('id, total, status, payment_method');

      if (ordersError) throw ordersError;

      // Get products stats
      const { data: products, error: productsError } = await supabase
        .from('products')
        .select('stock, price');

      if (productsError) throw productsError;

      // Get order items for products sold count
      const { data: orderItems, error: itemsError } = await supabase
        .from('order_items')
        .select('quantity');

      if (itemsError) throw itemsError;

      // Get batch allocations for COGS calculation
      const { data: allocations, error: allocationsError } = await supabase
        .from('batch_allocations')
        .select('quantity, cost_price_at_time');

      // Get inventory batches for inventory value calculation
      const { data: batches, error: batchesError } = await supabase
        .from('inventory_batches')
        .select('quantity_available, cost_price');

      // Get new customers (profiles created in last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { count: newCustomers, error: customersError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', thirtyDaysAgo.toISOString());

      if (customersError) throw customersError;

      const totalOrders = orders?.length || 0;
      const totalSales = orders?.reduce((sum, o) => sum + Number(o.total), 0) || 0;
      const productsSold = orderItems?.reduce((sum, i) => sum + i.quantity, 0) || 0;
      
      // Calculate COGS (Cost of Goods Sold) from FIFO batch allocations
      const totalCOGS = allocations?.reduce(
        (sum, a) => sum + Number(a.quantity) * Number(a.cost_price_at_time), 0
      ) || 0;
      
      // Calculate gross profit
      const grossProfit = totalSales - totalCOGS;
      
      // Calculate settled vs owed (delivered vs pending)
      const deliveredOrders = orders?.filter((o) => o.status === 'delivered') || [];
      const totalSettled = deliveredOrders.reduce((sum, o) => sum + Number(o.total), 0);
      const totalOwed = totalSales - totalSettled;

      // Offline sales (cash payments)
      const offlineSales = orders
        ?.filter((o) => o.payment_method === 'cash')
        .reduce((sum, o) => sum + Number(o.total), 0) || 0;

      // Calculate inventory value from FIFO batches (cost-based)
      const inventoryValue = batches?.reduce(
        (sum, b) => sum + Number(b.quantity_available) * Number(b.cost_price), 0
      ) || 0;

      const totalInventory = products?.reduce((sum, p) => sum + p.stock, 0) || 0;
      const totalRetailValue = products?.reduce((sum, p) => sum + p.price * p.stock, 0) || 0;
      const outOfStock = products?.filter((p) => p.stock === 0).length || 0;

      return {
        totalOrders,
        productsSold,
        newCustomers: newCustomers || 0,
        totalSales,
        totalSettled,
        totalOwed,
        offlineSales,
        totalInventory,
        totalRetailValue,
        inventoryValue, // FIFO-based cost value
        totalCOGS,
        grossProfit,
        outOfStock,
      };
    },
  });
}
