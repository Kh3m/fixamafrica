import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface CategoryInventoryValue {
  category: string;
  value: number;
  itemCount: number;
}

export function useCategoryInventoryBreakdown() {
  return useQuery({
    queryKey: ['inventory-breakdown-by-category'],
    queryFn: async () => {
      // Get all inventory batches with product info
      const { data: batches, error: batchError } = await supabase
        .from('inventory_batches')
        .select('quantity_available, cost_price, product_id')
        .gt('quantity_available', 0);

      if (batchError) throw batchError;

      // Get all products to map category
      const { data: products, error: prodError } = await supabase
        .from('products')
        .select('id, category');

      if (prodError) throw prodError;

      // Create a map of product_id to category
      const productCategoryMap: Record<string, string> = {};
      products?.forEach((p) => {
        productCategoryMap[p.id] = p.category;
      });

      // Aggregate by category
      const categoryAggregates: Record<string, { value: number; itemCount: number }> = {};

      batches?.forEach((batch) => {
        const category = productCategoryMap[batch.product_id] || 'Uncategorized';
        const batchValue = batch.quantity_available * batch.cost_price;

        if (!categoryAggregates[category]) {
          categoryAggregates[category] = { value: 0, itemCount: 0 };
        }
        categoryAggregates[category].value += batchValue;
        categoryAggregates[category].itemCount += batch.quantity_available;
      });

      // Convert to array and sort by value descending
      const result: CategoryInventoryValue[] = Object.entries(categoryAggregates)
        .map(([category, data]) => ({
          category,
          value: data.value,
          itemCount: data.itemCount,
        }))
        .sort((a, b) => b.value - a.value);

      return result;
    },
  });
}

export function useTotalInventoryValue() {
  return useQuery({
    queryKey: ['total-inventory-value'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('calculate_inventory_value');
      if (error) throw error;
      return data as number;
    },
  });
}
