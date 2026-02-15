import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface InitPaymentParams {
  orderId: string;
  amount: number;
  email: string;
  phone?: string;
  name: string;
}

export function useFlutterwavePayment() {
  const [isLoading, setIsLoading] = useState(false);

  const initializePayment = async (params: InitPaymentParams) => {
    setIsLoading(true);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      
      if (!sessionData.session) {
        toast({
          title: 'Authentication required',
          description: 'Please sign in to make a payment',
          variant: 'destructive',
        });
        return null;
      }

      const redirectUrl = `${window.location.origin}/orders/${params.orderId}?payment=callback`;

      const response = await supabase.functions.invoke('flutterwave-init', {
        body: {
          orderId: params.orderId,
          amount: params.amount,
          email: params.email,
          phone: params.phone || '',
          name: params.name,
          redirectUrl,
        },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Payment initialization failed');
      }

      const data = response.data;

      if (!data.success || !data.paymentLink) {
        throw new Error(data.error || 'Failed to get payment link');
      }

      return {
        paymentLink: data.paymentLink,
        txRef: data.txRef,
      };
    } catch (error: any) {
      console.error('Payment error:', error);
      toast({
        title: 'Payment Error',
        description: error.message || 'Failed to initialize payment',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    initializePayment,
    isLoading,
  };
}
