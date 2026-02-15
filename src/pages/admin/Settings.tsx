import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Store, CreditCard, Bell, Save, Loader2 } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useLogAdminAction } from '@/hooks/useAuditLog';

interface StoreSettings {
  id: string;
  store_name: string;
  store_email: string | null;
  store_phone: string | null;
  store_address: string | null;
  delivery_fee: number;
  free_delivery_threshold: number | null;
  currency: string;
  currency_symbol: string;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
  notify_new_orders: boolean | null;
  notify_low_stock: boolean | null;
  low_stock_threshold: number | null;
  notify_email: string | null;
}

export default function AdminSettings() {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const logAction = useLogAdminAction();

  const { data: fetchedSettings, isLoading } = useQuery({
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
  });

  useEffect(() => {
    if (fetchedSettings) {
      setSettings(fetchedSettings);
    }
  }, [fetchedSettings]);

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<StoreSettings>) => {
      if (!settings?.id) {
        const { error } = await supabase
          .from('store_settings')
          .insert(data as any);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('store_settings')
          .update(data)
          .eq('id', settings.id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['store-settings'] });
      logAction('update', 'settings', settings?.id, { updated_fields: 'store settings' });
      toast({ title: 'Settings saved successfully!' });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to save settings',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleSave = () => {
    if (!settings) return;
    const { id, ...data } = settings;
    updateMutation.mutate(data);
  };

  const updateField = (field: keyof StoreSettings, value: any) => {
    if (!settings) return;
    setSettings({ ...settings, [field]: value });
  };

  if (isLoading) {
    return (
      <AdminLayout title="Settings" subtitle="Loading settings...">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Settings" subtitle="Manage your store configuration">
      <Tabs defaultValue="store" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="store" className="gap-2">
            <Store className="h-4 w-4" />
            Store
          </TabsTrigger>
          <TabsTrigger value="payment" className="gap-2">
            <CreditCard className="h-4 w-4" />
            Payment
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            Alerts
          </TabsTrigger>
        </TabsList>

        {/* Store Settings */}
        <TabsContent value="store">
          <Card>
            <CardHeader>
              <CardTitle>Store Information</CardTitle>
              <CardDescription>
                Basic information about your store
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="store_name">Store Name</Label>
                  <Input
                    id="store_name"
                    value={settings?.store_name || ''}
                    onChange={(e) => updateField('store_name', e.target.value)}
                    placeholder="Your store name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store_email">Store Email</Label>
                  <Input
                    id="store_email"
                    type="email"
                    value={settings?.store_email || ''}
                    onChange={(e) => updateField('store_email', e.target.value)}
                    placeholder="contact@yourstore.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store_phone">Phone Number</Label>
                  <Input
                    id="store_phone"
                    value={settings?.store_phone || ''}
                    onChange={(e) => updateField('store_phone', e.target.value)}
                    placeholder="+234 xxx xxx xxxx"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store_address">Store Address</Label>
                  <Input
                    id="store_address"
                    value={settings?.store_address || ''}
                    onChange={(e) => updateField('store_address', e.target.value)}
                    placeholder="Your store address"
                  />
                </div>
              </div>

              <div className="border-t pt-6">
                <h4 className="font-medium mb-4">Delivery Settings</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="delivery_fee">Delivery Fee (₦)</Label>
                    <Input
                      id="delivery_fee"
                      type="number"
                      value={settings?.delivery_fee || 0}
                      onChange={(e) => updateField('delivery_fee', Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="free_delivery">Free Delivery Threshold (₦)</Label>
                    <Input
                      id="free_delivery"
                      type="number"
                      value={settings?.free_delivery_threshold || ''}
                      onChange={(e) => updateField('free_delivery_threshold', e.target.value ? Number(e.target.value) : null)}
                      placeholder="Minimum order for free delivery"
                    />
                  </div>
                </div>
              </div>

              <Button onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payment Settings */}
        <TabsContent value="payment">
          <Card>
            <CardHeader>
              <CardTitle>Payment Settings</CardTitle>
              <CardDescription>
                Configure your bank details for transfer payments
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="bank_name">Bank Name</Label>
                  <Input
                    id="bank_name"
                    value={settings?.bank_name || ''}
                    onChange={(e) => updateField('bank_name', e.target.value)}
                    placeholder="e.g. First Bank, GTBank"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="account_number">Account Number</Label>
                  <Input
                    id="account_number"
                    value={settings?.account_number || ''}
                    onChange={(e) => updateField('account_number', e.target.value)}
                    placeholder="Your bank account number"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="account_name">Account Name</Label>
                  <Input
                    id="account_name"
                    value={settings?.account_name || ''}
                    onChange={(e) => updateField('account_name', e.target.value)}
                    placeholder="Name on the account"
                  />
                </div>
              </div>

              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm text-muted-foreground">
                  <strong>Note:</strong> These details will be shown to customers who choose bank transfer as their payment method.
                </p>
              </div>

              <Button onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notification Settings */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>
                Configure alerts and notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="notify_orders">New Order Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Get notified when a new order is placed
                    </p>
                  </div>
                  <Switch
                    id="notify_orders"
                    checked={settings?.notify_new_orders || false}
                    onCheckedChange={(checked) => updateField('notify_new_orders', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="notify_stock">Low Stock Alerts</Label>
                    <p className="text-sm text-muted-foreground">
                      Get alerts when products are running low
                    </p>
                  </div>
                  <Switch
                    id="notify_stock"
                    checked={settings?.notify_low_stock || false}
                    onCheckedChange={(checked) => updateField('notify_low_stock', checked)}
                  />
                </div>
              </div>

              {settings?.notify_low_stock && (
                <div className="space-y-2">
                  <Label htmlFor="low_stock_threshold">Low Stock Threshold</Label>
                  <Input
                    id="low_stock_threshold"
                    type="number"
                    value={settings?.low_stock_threshold || 10}
                    onChange={(e) => updateField('low_stock_threshold', Number(e.target.value))}
                    className="max-w-[200px]"
                  />
                  <p className="text-sm text-muted-foreground">
                    Alert when stock falls below this number
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="notify_email">Notification Email</Label>
                <Input
                  id="notify_email"
                  type="email"
                  value={settings?.notify_email || ''}
                  onChange={(e) => updateField('notify_email', e.target.value)}
                  placeholder="Where to send notifications"
                />
              </div>

              <Button onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminLayout>
  );
}
