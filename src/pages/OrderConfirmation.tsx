import { useEffect, useState } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Package, Truck, CheckCircle, Clock, CreditCard, AlertCircle, Loader2 } from 'lucide-react';
import { StoreHeader } from '@/components/layout/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string | null;
  quantity: number;
  price: number;
  variation: string | null;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  payment_method: string | null;
  payment_status: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  shipping_address: any;
  notes: string | null;
  created_at: string;
}

export default function OrderConfirmation() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isPaymentCallback = searchParams.get('payment') === 'callback';
  const status = searchParams.get('status');
  const transactionId = searchParams.get('transaction_id');
  const [isVerifying, setIsVerifying] = useState(false);

  // Verify payment with Flutterwave on callback
  useEffect(() => {
    const verifyPayment = async () => {
      if (!isPaymentCallback || !id || !transactionId || status !== 'successful') return;
      
      setIsVerifying(true);
      try {
        const response = await supabase.functions.invoke('flutterwave-verify', {
          body: { orderId: id, transactionId },
        });

        if (response.data?.success && response.data?.payment_status === 'paid') {
          setOrder(prev => prev ? { ...prev, payment_status: 'paid', status: 'confirmed' } : null);
          toast({
            title: 'Payment Successful!',
            description: 'Your payment has been processed successfully.',
          });
        }
      } catch (error) {
        console.error('Payment verification error:', error);
      } finally {
        setIsVerifying(false);
      }
    };

    verifyPayment();
  }, [isPaymentCallback, id, transactionId, status]);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!id || !user) return;

      const { data: orderData } = await supabase
        .from('orders')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (orderData) {
        setOrder(orderData);

        const { data: itemsData } = await supabase
          .from('order_items')
          .select('*')
          .eq('order_id', id);

        setItems(itemsData || []);

        if (isPaymentCallback && status === 'cancelled') {
          toast({
            title: 'Payment Cancelled',
            description: 'Your payment was cancelled. You can try again later.',
            variant: 'destructive',
          });
        }
      }

      setIsLoading(false);
    };

    fetchOrder();

    // Subscribe to realtime updates for this order
    if (id) {
      const channel = supabase
        .channel(`order-${id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'orders',
            filter: `id=eq.${id}`,
          },
          (payload) => {
            setOrder(prev => prev ? { ...prev, ...payload.new } as Order : null);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [id, user, isPaymentCallback, status]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-5 w-5" />;
      case 'processing':
        return <Package className="h-5 w-5" />;
      case 'shipped':
        return <Truck className="h-5 w-5" />;
      case 'delivered':
        return <CheckCircle className="h-5 w-5" />;
      default:
        return <Clock className="h-5 w-5" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <StoreHeader />
        <main className="container mx-auto px-4 py-16 text-center">
          <p>Loading order...</p>
        </main>
        <StoreFooter />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background">
        <StoreHeader />
        <main className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Order not found</h1>
          <Link to="/">
            <Button>Back to Home</Button>
          </Link>
        </main>
        <StoreFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <StoreHeader />

      <main className="container mx-auto px-4 py-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6">
          <ArrowLeft className="h-4 w-4" />
          Continue Shopping
        </Link>

        <div className="max-w-3xl mx-auto">
          {/* Payment Status Alert */}
          {isPaymentCallback && (
            <div className="mb-6">
              {status === 'successful' ? (
                <Alert className="border-success bg-success/10">
                  <CheckCircle className="h-4 w-4 text-success" />
                  <AlertTitle className="text-success">Payment Successful!</AlertTitle>
                  <AlertDescription>
                    Your payment has been processed. Your order is now being prepared.
                  </AlertDescription>
                </Alert>
              ) : status === 'cancelled' ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Payment Cancelled</AlertTitle>
                  <AlertDescription>
                    Your payment was cancelled. The order has been saved - you can pay later.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <AlertTitle>Processing Payment</AlertTitle>
                  <AlertDescription>
                    We're confirming your payment. This may take a moment...
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* Success Header */}
           <div className={`rounded-2xl p-8 text-center mb-8 ${
             order.payment_status === 'paid' 
               ? 'bg-success/10' 
               : 'bg-warning/10'
           }`}>
             <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
               order.payment_status === 'paid' 
                 ? 'bg-success/20' 
                 : 'bg-warning/20'
             }`}>
               {order.payment_status === 'paid' ? (
                 <CheckCircle className="h-8 w-8 text-success" />
               ) : (
                 <Clock className="h-8 w-8 text-warning" />
               )}
             </div>
             <h1 className={`text-2xl font-bold mb-2 ${
               order.payment_status === 'paid' ? 'text-success' : 'text-warning'
             }`}>
               {order.payment_status === 'paid' 
                 ? 'Order Confirmed!' 
                 : 'Order Placed'}
             </h1>
             <p className="text-muted-foreground">
               {order.payment_status === 'paid'
                 ? 'Thank you for your order. Your order is now being prepared.'
                 : 'Awaiting payment confirmation. Complete your payment to proceed.'}
             </p>
           </div>

          <div className="bg-card rounded-2xl p-6 shadow-card mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-sm text-muted-foreground">Order Number</p>
                <p className="text-lg font-bold">{order.order_number}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant={
                    order.payment_status === 'paid'
                      ? 'success'
                      : order.payment_status === 'pending'
                      ? 'secondary'
                      : 'destructive'
                  }
                  className="gap-1"
                >
                  <CreditCard className="h-3 w-3" />
                  {order.payment_status === 'paid' ? 'Paid' : 'Awaiting Confirmation'}
                </Badge>
                <Badge
                  variant={
                    order.status === 'delivered'
                      ? 'success'
                      : order.status === 'cancelled'
                      ? 'destructive'
                      : 'secondary'
                  }
                  className="gap-1"
                >
                  {getStatusIcon(order.status)}
                  {order.status}
                </Badge>
              </div>
            </div>

            <Separator className="my-6" />

            {/* Items */}
            <div className="space-y-4 mb-6">
              {items.map((item) => (
                <div key={item.id} className="flex gap-4">
                  <img
                    src={item.product_image || '/placeholder.svg'}
                    alt={item.product_name}
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                  <div className="flex-1">
                    <p className="font-medium">{item.product_name}</p>
                    {item.variation && (
                      <p className="text-sm text-muted-foreground">{item.variation}</p>
                    )}
                    <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold">₦{(item.price * item.quantity).toLocaleString()}</p>
                </div>
              ))}
            </div>

            <Separator className="my-6" />

            {/* Summary */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>₦{Number(order.subtotal).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery Fee</span>
                <span>₦{Number(order.delivery_fee).toLocaleString()}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <span className="text-primary">₦{Number(order.total).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          {order.shipping_address && (
            <div className="bg-card rounded-2xl p-6 shadow-card">
              <h3 className="font-semibold mb-4">Shipping Address</h3>
              <p className="text-muted-foreground">
                {order.shipping_address.fullName}<br />
                {order.shipping_address.streetAddress}<br />
                {order.shipping_address.city}, {order.shipping_address.state}<br />
                {order.shipping_address.phone}
              </p>
            </div>
          )}
        </div>
      </main>

      <StoreFooter />
    </div>
  );
}
