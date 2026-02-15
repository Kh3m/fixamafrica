import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface BatchAllocation {
  id: string;
  order_item_id: string;
  batch_id: string;
  quantity: number;
  cost_price_at_time: number;
  created_at: string;
  batch?: {
    created_at: string;
    product_id: string;
  };
}

export interface OrderItemWithAllocations {
  order_item_id: string;
  product_name: string;
  allocations: BatchAllocation[];
  total_cost: number;
}

export function useBatchAllocationsForOrder(orderId: string | undefined) {
  return useQuery({
    queryKey: ['batch-allocations', 'order', orderId],
    queryFn: async () => {
      if (!orderId) return [];

      // First get the order items for this order
      const { data: orderItems, error: itemsError } = await supabase
        .from('order_items')
        .select('id, product_name')
        .eq('order_id', orderId);

      if (itemsError) throw itemsError;
      if (!orderItems?.length) return [];

      // Get all allocations for these order items
      const orderItemIds = orderItems.map((item) => item.id);
      const { data: allocations, error: allocError } = await supabase
        .from('batch_allocations')
        .select('*, batch:inventory_batches(created_at, product_id)')
        .in('order_item_id', orderItemIds);

      if (allocError) throw allocError;

      // Group allocations by order item
      const result: OrderItemWithAllocations[] = orderItems.map((item) => {
        const itemAllocations = (allocations || []).filter(
          (a) => a.order_item_id === item.id
        ) as BatchAllocation[];

        const totalCost = itemAllocations.reduce(
          (sum, a) => sum + a.quantity * Number(a.cost_price_at_time),
          0
        );

        return {
          order_item_id: item.id,
          product_name: item.product_name,
          allocations: itemAllocations,
          total_cost: totalCost,
        };
      });

      return result;
    },
    enabled: !!orderId,
  });
}

export function useOrderCOGS(orderId: string | undefined) {
  return useQuery({
    queryKey: ['order-cogs', orderId],
    queryFn: async () => {
      if (!orderId) return 0;

      const { data, error } = await supabase.rpc('calculate_order_cogs', {
        p_order_id: orderId,
      });

      if (error) throw error;
      return Number(data) || 0;
    },
    enabled: !!orderId,
  });
}
