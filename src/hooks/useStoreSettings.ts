import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface StoreSettings {
  id: string;
  store_name: string;
  store_email: string | null;
  store_phone: string | null;
  store_address: string | null;
  delivery_fee: number;
  free_delivery_threshold: number | null;
  currency: string;
  currency_symbol: string;
  logo_url: string | null;
}

export function useStoreSettings() {
  const { data: settings, isLoading } = useQuery({
    queryKey: ['store-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('store_settings')
        .select('*')
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data as StoreSettings | null;
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  const deliveryFee = settings?.delivery_fee ?? 2500;
  const freeDeliveryThreshold = settings?.free_delivery_threshold ?? null;

  return {
    settings,
    isLoading,
    deliveryFee,
    freeDeliveryThreshold,
    currencySymbol: settings?.currency_symbol ?? '₦',
  };
}
