import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface InventoryBatch {
  id: string;
  product_id: string;
  quantity_available: number;
  cost_price: number;
  created_at: string;
  updated_at: string;
  product?: {
    name: string;
    price: number;
  };
}

export function useInventoryBatches(productId?: string) {
  return useQuery({
    queryKey: ['inventory-batches', productId],
    queryFn: async () => {
      let query = supabase
        .from('inventory_batches')
        .select('*')
        .order('created_at', { ascending: true });

      if (productId) {
        query = query.eq('product_id', productId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as InventoryBatch[];
    },
  });
}

export function useInventoryBatchesWithProducts() {
  return useQuery({
    queryKey: ['inventory-batches-with-products'],
    queryFn: async () => {
      // Fetch batches
      const { data: batches, error: batchError } = await supabase
        .from('inventory_batches')
        .select('*')
        .gt('quantity_available', 0)
        .order('created_at', { ascending: true });

      if (batchError) throw batchError;

      // Fetch products for names
      const { data: products, error: productError } = await supabase
        .from('products')
        .select('id, name, price');

      if (productError) throw productError;

      const productMap = new Map(products?.map(p => [p.id, p]));

      return (batches || []).map(batch => ({
        ...batch,
        product: productMap.get(batch.product_id),
      })) as InventoryBatch[];
    },
  });
}

export function useAddInventoryBatch() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ 
      productId, 
      quantity, 
      costPrice 
    }: { 
      productId: string; 
      quantity: number; 
      costPrice: number;
    }) => {
      // Use the database function for atomic batch addition
      const { data, error } = await supabase.rpc('add_inventory_batch', {
        p_product_id: productId,
        p_quantity: quantity,
        p_cost_price: costPrice,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-batches'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast({ title: 'Inventory batch added successfully' });
    },
    onError: (error) => {
      toast({ 
        title: 'Failed to add inventory batch', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });
}

export function useUpdateInventoryBatch() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ 
      id, 
      quantity, 
      costPrice 
    }: { 
      id: string; 
      quantity?: number; 
      costPrice?: number;
    }) => {
      const updates: Record<string, number> = {};
      if (quantity !== undefined) updates.quantity_available = quantity;
      if (costPrice !== undefined) updates.cost_price = costPrice;

      const { data, error } = await supabase
        .from('inventory_batches')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      
      // Sync product stock after updating batch
      const batch = data as InventoryBatch;
      await supabase.rpc('sync_product_stock_from_batches', {
        p_product_id: batch.product_id,
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-batches'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-batches-with-products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-stats'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast({ title: 'Inventory batch updated' });
    },
    onError: (error) => {
      toast({ 
        title: 'Failed to update batch', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });
}

export function useDeleteInventoryBatch() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (batchId: string) => {
      // Get the batch first to know the product_id
      const { data: batch, error: fetchError } = await supabase
        .from('inventory_batches')
        .select('product_id, quantity_available')
        .eq('id', batchId)
        .single();

      if (fetchError) throw fetchError;

      // Delete the batch
      const { error: deleteError } = await supabase
        .from('inventory_batches')
        .delete()
        .eq('id', batchId);

      if (deleteError) throw deleteError;

      // Sync product stock after deletion
      await supabase.rpc('sync_product_stock_from_batches', {
        p_product_id: batch.product_id,
      });

      return { productId: batch.product_id, quantityRemoved: batch.quantity_available };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['inventory-batches'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-batches-with-products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-stats'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast({ 
        title: 'Batch deleted', 
        description: `Removed ${data.quantityRemoved} units from inventory` 
      });
    },
    onError: (error) => {
      toast({ 
        title: 'Failed to delete batch', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });
}

export function useInventoryStats() {
  return useQuery({
    queryKey: ['inventory-stats'],
    queryFn: async () => {
      const { data: batches, error } = await supabase
        .from('inventory_batches')
        .select('quantity_available, cost_price');

      if (error) throw error;

      const totalBatches = batches?.length || 0;
      const activeBatches = batches?.filter(b => b.quantity_available > 0).length || 0;
      const totalUnits = batches?.reduce((sum, b) => sum + b.quantity_available, 0) || 0;
      const inventoryValue = batches?.reduce(
        (sum, b) => sum + b.quantity_available * Number(b.cost_price), 0
      ) || 0;

      return {
        totalBatches,
        activeBatches,
        totalUnits,
        inventoryValue,
      };
    },
  });
}
