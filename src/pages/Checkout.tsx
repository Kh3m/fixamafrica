import { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, CreditCard, Truck, Check, AlertTriangle } from 'lucide-react';
import { StoreHeader } from '@/components/layout/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { AddressSelector } from '@/components/checkout/AddressSelector';
import { useFlutterwavePayment } from '@/hooks/useFlutterwavePayment';
import { useStoreSettings } from '@/hooks/useStoreSettings';

interface SelectedAddress {
  id: string;
  label: string | null;
  street_address: string;
  city: string;
  state: string;
  postal_code: string | null;
  country: string;
  is_default: boolean | null;
}

export default function Checkout() {
  const navigate = useNavigate();
  const { items, totalPrice, clearCart } = useCart();
  const { user, profile } = useAuth();
  const { deliveryFee, freeDeliveryThreshold } = useStoreSettings();

  const [isLoading, setIsLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const { initializePayment, isLoading: isPaymentLoading } = useFlutterwavePayment();
  const [selectedAddress, setSelectedAddress] = useState<SelectedAddress | null>(null);
  const [stockErrors, setStockErrors] = useState<{ productId: string; name: string; available: number; requested: number }[]>([]);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [formData, setFormData] = useState({
    fullName: profile?.full_name || '',
    phone: profile?.phone || '',
    email: user?.email || '',
    streetAddress: '',
    city: '',
    state: '',
    notes: '',
  });

  const qualifiesForFreeDelivery = freeDeliveryThreshold && totalPrice >= freeDeliveryThreshold;
  const effectiveDeliveryFee = qualifiesForFreeDelivery ? 0 : deliveryFee;
  const grandTotal = totalPrice + effectiveDeliveryFee;

  const handleSelectAddress = useCallback((address: SelectedAddress | null) => {
    setSelectedAddress(address);
    setUseNewAddress(false);
  }, []);

  const handleUseNewAddress = useCallback(() => {
    setSelectedAddress(null);
    setUseNewAddress(true);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (items.length === 0) {
      toast({
        title: 'Cart is empty',
        description: 'Add some items to your cart first',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    setStockErrors([]);

    try {
      // If no user, sign in anonymously for guest checkout
      let currentUser = user;
      if (!currentUser) {
        const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
        if (anonError) throw anonError;
        currentUser = anonData.user;
      }

      if (!currentUser) {
        throw new Error('Failed to create guest session');
      }

      // Validate stock availability before placing order
      const productIds = items.map(item => item.product.id);
      const { data: currentProducts, error: stockError } = await supabase
        .from('products')
        .select('id, name, stock')
        .in('id', productIds);

      if (stockError) throw stockError;

      const errors: typeof stockErrors = [];
      for (const item of items) {
        const product = currentProducts?.find(p => p.id === item.product.id);
        if (!product) {
          errors.push({
            productId: item.product.id,
            name: item.product.name,
            available: 0,
            requested: item.quantity,
          });
        } else if (product.stock < item.quantity) {
          errors.push({
            productId: item.product.id,
            name: product.name,
            available: product.stock,
            requested: item.quantity,
          });
        }
      }

      if (errors.length > 0) {
        setStockErrors(errors);
        setIsLoading(false);
        toast({
          title: 'Stock unavailable',
          description: 'Some items in your cart are out of stock or have insufficient quantity.',
          variant: 'destructive',
        });
        return;
      }
      // Build shipping address from selected address or form
      const shippingAddress = selectedAddress && !useNewAddress
        ? {
            fullName: formData.fullName,
            phone: formData.phone,
            email: formData.email,
            streetAddress: selectedAddress.street_address,
            city: selectedAddress.city,
            state: selectedAddress.state,
            postalCode: selectedAddress.postal_code,
          }
        : {
            fullName: formData.fullName,
            phone: formData.phone,
            email: formData.email,
            streetAddress: formData.streetAddress,
            city: formData.city,
            state: formData.state,
          };

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: currentUser.id,
          order_number: 'TEMP', // Will be replaced by trigger
          subtotal: totalPrice,
          delivery_fee: effectiveDeliveryFee,
          total: grandTotal,
          payment_method: paymentMethod as 'card' | 'transfer' | 'cash',
          address_id: selectedAddress && !useNewAddress ? selectedAddress.id : null,
          shipping_address: shippingAddress,
          notes: formData.notes || null,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        product_name: item.product.name,
        product_image: item.product.images[0],
        quantity: item.quantity,
        price: item.product.price,
        variation: item.variation,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Handle payment based on method
      if (paymentMethod === 'card') {
        // Initialize Flutterwave payment
        const paymentResult = await initializePayment({
          orderId: order.id,
          amount: grandTotal,
          email: formData.email,
          phone: formData.phone,
          name: formData.fullName,
        });

        if (paymentResult?.paymentLink) {
          // Clear cart before redirecting to payment
          clearCart();
          toast({
            title: 'Redirecting to payment...',
            description: 'Complete your payment to confirm the order',
          });
          // Redirect to Flutterwave payment page
          window.location.href = paymentResult.paymentLink;
          return;
        } else {
          // Payment init failed, but order is created
          toast({
            title: 'Order created',
            description: 'Payment initialization failed. You can pay later from your order page.',
            variant: 'destructive',
          });
          clearCart();
          navigate(`/orders/${order.id}`);
          return;
        }
      }

      // For transfer and cash, just redirect to order page
      clearCart();
      toast({
        title: 'Order placed successfully!',
        description: `Your order ${order.order_number} has been placed`,
      });
      navigate(`/orders/${order.id}`);
    } catch (error: any) {
      toast({
        title: 'Failed to place order',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Guest checkout is allowed - no user check needed

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <StoreHeader />
        <main className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Your cart is empty</h1>
          <Link to="/">
            <Button size="lg">Continue Shopping</Button>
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
        <Link to="/cart" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6">
          <ArrowLeft className="h-4 w-4" />
          Back to Cart
        </Link>

        <h1 className="text-3xl font-bold mb-8">Checkout</h1>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Checkout Form */}
            <div className="lg:col-span-2 space-y-8">
              {/* Shipping Address */}
              <div className="bg-card rounded-2xl p-6 shadow-card">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Shipping Address</h2>
                    <p className="text-sm text-muted-foreground">Where should we deliver?</p>
                  </div>
                </div>

                {/* Contact Info - always shown */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <Separator className="my-6" />

                {/* Address Selection - only show for logged in users with saved addresses */}
                {user ? (
                  <>
                    <div className="mb-4">
                      <Label className="text-base font-medium">Delivery Address</Label>
                    </div>

                    <AddressSelector
                      userId={user.id}
                      selectedAddressId={selectedAddress?.id || (useNewAddress ? 'new' : null)}
                      onSelectAddress={handleSelectAddress}
                      onUseNewAddress={handleUseNewAddress}
                    />

                    {/* New Address Form - shown when using new address */}
                    {useNewAddress && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-6 border-t">
                        <div className="space-y-2 md:col-span-2">
                          <Label htmlFor="streetAddress">Street Address</Label>
                          <Input
                            id="streetAddress"
                            name="streetAddress"
                            value={formData.streetAddress}
                            onChange={handleInputChange}
                            placeholder="House number, street name"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="city">City</Label>
                          <Input
                            id="city"
                            name="city"
                            value={formData.city}
                            onChange={handleInputChange}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="state">State</Label>
                          <Input
                            id="state"
                            name="state"
                            value={formData.state}
                            onChange={handleInputChange}
                            required
                          />
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  /* Guest checkout - show address form directly */
                  <>
                    <div className="mb-4">
                      <Label className="text-base font-medium">Delivery Address</Label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="streetAddress">Street Address</Label>
                        <Input
                          id="streetAddress"
                          name="streetAddress"
                          value={formData.streetAddress}
                          onChange={handleInputChange}
                          placeholder="House number, street name"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="city">City</Label>
                        <Input
                          id="city"
                          name="city"
                          value={formData.city}
                          onChange={handleInputChange}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="state">State</Label>
                        <Input
                          id="state"
                          name="state"
                          value={formData.state}
                          onChange={handleInputChange}
                          required
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Payment Method */}
              <div className="bg-card rounded-2xl p-6 shadow-card">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Payment Method</h2>
                    <p className="text-sm text-muted-foreground">Select how you want to pay</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 rounded-xl border-2 border-primary bg-primary/5">
                   <CreditCard className="h-5 w-5 text-primary" />
                   <div className="flex-1">
                     <p className="font-medium">Pay Online</p>
                     <p className="text-sm text-muted-foreground">Card, bank transfer, USSD via Flutterwave</p>
                   </div>
                 </div>
              </div>

              {/* Order Notes */}
              <div className="bg-card rounded-2xl p-6 shadow-card">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Truck className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Delivery Notes</h2>
                    <p className="text-sm text-muted-foreground">Any special instructions?</p>
                  </div>
                </div>

                <Textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Add any delivery instructions or notes..."
                  rows={3}
                />
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-card rounded-2xl p-6 shadow-card sticky top-24">
                <h2 className="text-xl font-bold mb-6">Order Summary</h2>

                {stockErrors.length > 0 && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <p className="font-medium mb-2">Stock issues:</p>
                      <ul className="text-sm space-y-1">
                        {stockErrors.map((err) => (
                          <li key={err.productId}>
                            <strong>{err.name}</strong>: {err.available === 0 ? 'Out of stock' : `Only ${err.available} available (you requested ${err.requested})`}
                          </li>
                        ))}
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-4 mb-6">
                  {items.map((item) => (
                    <div key={`${item.product.id}-${item.variation}`} className="flex gap-3">
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-16 h-16 rounded-lg object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm line-clamp-1">{item.product.name}</p>
                        <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                        <p className="text-sm font-semibold text-primary">
                          ₦{(item.product.price * item.quantity).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <Separator className="my-4" />

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">₦{totalPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery Fee</span>
                    {qualifiesForFreeDelivery ? (
                      <span className="font-medium text-green-600">Free</span>
                    ) : (
                      <span className="font-medium">₦{effectiveDeliveryFee.toLocaleString()}</span>
                    )}
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <span className="text-lg font-bold">Total</span>
                    <span className="text-lg font-bold text-primary">₦{grandTotal.toLocaleString()}</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full mt-6 gap-2"
                  disabled={isLoading || isPaymentLoading}
                >
                  {isLoading || isPaymentLoading ? 'Processing...' : paymentMethod === 'card' ? 'Pay Now' : 'Place Order'}
                  <Check className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </form>
      </main>

      <StoreFooter />
    </div>
  );
}
