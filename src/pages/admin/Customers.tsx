import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Users, ShoppingBag, TrendingUp, Mail, Phone, MapPin, Eye } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface CustomerData {
  user_id: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
  total_orders: number;
  total_spent: number;
  addresses: Array<{
    street_address: string;
    city: string;
    state: string;
  }>;
}

export default function AdminCustomers() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerData | null>(null);

  const { data: customers, isLoading } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: async () => {
      // Fetch profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch orders for each profile
      const customersWithOrders = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { data: orders } = await supabase
            .from('orders')
            .select('total')
            .eq('user_id', profile.user_id);

          const { data: addresses } = await supabase
            .from('addresses')
            .select('street_address, city, state')
            .eq('user_id', profile.user_id);

          return {
            user_id: profile.user_id,
            full_name: profile.full_name,
            phone: profile.phone,
            created_at: profile.created_at,
            total_orders: orders?.length || 0,
            total_spent: orders?.reduce((sum, o) => sum + Number(o.total), 0) || 0,
            addresses: addresses || [],
          };
        })
      );

      return customersWithOrders;
    },
  });

  const filteredCustomers = customers?.filter((customer) =>
    customer.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    customer.phone?.includes(searchQuery)
  );

  const stats = {
    totalCustomers: customers?.length || 0,
    activeCustomers: customers?.filter((c) => c.total_orders > 0).length || 0,
    totalRevenue: customers?.reduce((sum, c) => sum + c.total_spent, 0) || 0,
    avgOrderValue: customers?.length
      ? (customers.reduce((sum, c) => sum + c.total_spent, 0) / 
         customers.reduce((sum, c) => sum + c.total_orders, 0) || 0)
      : 0,
  };

  return (
    <AdminLayout title="Customers" subtitle="Manage your customer base">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Customers</p>
                <p className="text-2xl font-bold">{stats.totalCustomers}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <ShoppingBag className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Customers</p>
                <p className="text-2xl font-bold">{stats.activeCustomers}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold">₦{stats.totalRevenue.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
                <ShoppingBag className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg Order Value</p>
                <p className="text-2xl font-bold">₦{Math.round(stats.avgOrderValue).toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customer List */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>Customer Directory</CardTitle>
              <CardDescription>View and manage all registered customers</CardDescription>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading customers...</div>
          ) : filteredCustomers?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No customers found</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead className="text-center">Orders</TableHead>
                  <TableHead className="text-right">Total Spent</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers?.map((customer) => (
                  <TableRow key={customer.user_id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-sm font-semibold text-primary">
                            {customer.full_name?.charAt(0) || '?'}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{customer.full_name || 'Unknown'}</p>
                          {customer.addresses[0] && (
                            <p className="text-xs text-muted-foreground">
                              {customer.addresses[0].city}, {customer.addresses[0].state}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {customer.phone ? (
                        <div className="flex items-center gap-1 text-sm">
                          <Phone className="h-3 w-3" />
                          {customer.phone}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">No phone</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={customer.total_orders > 0 ? 'default' : 'secondary'}>
                        {customer.total_orders}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      ₦{customer.total_spent.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(customer.created_at), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedCustomer(customer)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Customer Details</DialogTitle>
                            <DialogDescription>
                              View detailed information about this customer
                            </DialogDescription>
                          </DialogHeader>
                          {selectedCustomer && (
                            <div className="space-y-4">
                              <div className="flex items-center gap-4">
                                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                                  <span className="text-2xl font-bold text-primary">
                                    {selectedCustomer.full_name?.charAt(0) || '?'}
                                  </span>
                                </div>
                                <div>
                                  <h3 className="text-lg font-semibold">
                                    {selectedCustomer.full_name || 'Unknown'}
                                  </h3>
                                  <p className="text-sm text-muted-foreground">
                                    Customer since {format(new Date(selectedCustomer.created_at), 'MMMM yyyy')}
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <Card>
                                  <CardContent className="p-4 text-center">
                                    <p className="text-2xl font-bold">{selectedCustomer.total_orders}</p>
                                    <p className="text-sm text-muted-foreground">Total Orders</p>
                                  </CardContent>
                                </Card>
                                <Card>
                                  <CardContent className="p-4 text-center">
                                    <p className="text-2xl font-bold">₦{selectedCustomer.total_spent.toLocaleString()}</p>
                                    <p className="text-sm text-muted-foreground">Total Spent</p>
                                  </CardContent>
                                </Card>
                              </div>

                              {selectedCustomer.phone && (
                                <div className="flex items-center gap-2 text-sm">
                                  <Phone className="h-4 w-4 text-muted-foreground" />
                                  {selectedCustomer.phone}
                                </div>
                              )}

                              {selectedCustomer.addresses.length > 0 && (
                                <div>
                                  <p className="text-sm font-medium mb-2">Addresses</p>
                                  {selectedCustomer.addresses.map((addr, i) => (
                                    <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                      <MapPin className="h-4 w-4 mt-0.5" />
                                      <span>{addr.street_address}, {addr.city}, {addr.state}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
