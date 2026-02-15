import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface LowStockProduct {
  id: string;
  name: string;
  stock: number;
  category: string;
  images: string[];
}

export function useLowStockProducts(threshold: number = 10) {
  return useQuery({
    queryKey: ['low-stock-products', threshold],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, stock, category, images')
        .eq('status', 'active')
        .lte('stock', threshold)
        .order('stock', { ascending: true });

      if (error) throw error;
      return data as LowStockProduct[];
    },
  });
}

export function useStoreSettings() {
  return useQuery({
    queryKey: ['store-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('store_settings')
        .select('*')
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}
