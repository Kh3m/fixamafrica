import { useQuery } from '@tanstack/react-query';
import { TrendingUp, TrendingDown, ShoppingCart, Users, Package, ArrowUpRight, ArrowDownRight, Warehouse, PiggyBank } from 'lucide-react';
import { NairaIcon } from '@/components/icons/NairaIcon';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

const COLORS = ['hsl(32, 100%, 50%)', 'hsl(142, 76%, 36%)', 'hsl(45, 93%, 47%)', 'hsl(0, 84%, 60%)', 'hsl(200, 80%, 50%)'];

export default function AdminAnalytics() {
  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => {
      const today = new Date();
      const last30Days = subDays(today, 30);
      const last7Days = subDays(today, 7);

      // Fetch orders
      const { data: orders } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .gte('created_at', last30Days.toISOString());

      // Fetch customers
      const { data: customers } = await supabase
        .from('profiles')
        .select('created_at');

      // Fetch products
      const { data: products } = await supabase
        .from('products')
        .select('category, name, stock');

      // Calculate daily revenue for chart
      const dailyRevenue: Record<string, number> = {};
      const dailyOrders: Record<string, number> = {};
      
      for (let i = 29; i >= 0; i--) {
        const date = format(subDays(today, i), 'MMM dd');
        dailyRevenue[date] = 0;
        dailyOrders[date] = 0;
      }

      orders?.forEach((order) => {
        const date = format(new Date(order.created_at), 'MMM dd');
        if (dailyRevenue[date] !== undefined) {
          dailyRevenue[date] += Number(order.total);
          dailyOrders[date] += 1;
        }
      });

      const revenueChartData = Object.entries(dailyRevenue).map(([date, revenue]) => ({
        date,
        revenue,
        orders: dailyOrders[date],
      }));

      // Category breakdown
      const categoryBreakdown: Record<string, number> = {};
      orders?.forEach((order) => {
        order.order_items?.forEach((item: any) => {
          // Get category from product name prefix or default
          const category = 'Sales';
          categoryBreakdown[category] = (categoryBreakdown[category] || 0) + Number(item.price) * item.quantity;
        });
      });

      // Product category counts
      const productCategories: Record<string, number> = {};
      products?.forEach((p) => {
        productCategories[p.category] = (productCategories[p.category] || 0) + 1;
      });

      const categoryChartData = Object.entries(productCategories).map(([name, value]) => ({
        name,
        value,
      }));

      // Calculate stats
      const totalRevenue = orders?.reduce((sum, o) => sum + Number(o.total), 0) || 0;
      const totalOrders = orders?.length || 0;
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
      
      const last7DaysOrders = orders?.filter(
        (o) => new Date(o.created_at) >= last7Days
      ) || [];
      const thisWeekRevenue = last7DaysOrders.reduce((sum, o) => sum + Number(o.total), 0);

      const previous7Days = orders?.filter(
        (o) => new Date(o.created_at) >= subDays(today, 14) && new Date(o.created_at) < last7Days
      ) || [];
      const lastWeekRevenue = previous7Days.reduce((sum, o) => sum + Number(o.total), 0);

      const revenueGrowth = lastWeekRevenue > 0 
        ? ((thisWeekRevenue - lastWeekRevenue) / lastWeekRevenue) * 100 
        : 0;

      // Order status breakdown
      const statusBreakdown: Record<string, number> = {};
      orders?.forEach((o) => {
        statusBreakdown[o.status] = (statusBreakdown[o.status] || 0) + 1;
      });

      const statusChartData = Object.entries(statusBreakdown).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }));

      // New customers this month
      const newCustomers = customers?.filter(
        (c) => new Date(c.created_at) >= last30Days
      ).length || 0;

      // Top products (from order items)
      const productSales: Record<string, { name: string; quantity: number; revenue: number }> = {};
      orders?.forEach((order) => {
        order.order_items?.forEach((item: any) => {
          if (!productSales[item.product_id]) {
            productSales[item.product_id] = { name: item.product_name, quantity: 0, revenue: 0 };
          }
          productSales[item.product_id].quantity += item.quantity;
          productSales[item.product_id].revenue += Number(item.price) * item.quantity;
        });
      });

      const topProducts = Object.values(productSales)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      // FIFO-based calculations
      const { data: allocations } = await supabase
        .from('batch_allocations')
        .select('quantity, cost_price_at_time');

      const { data: batches } = await supabase
        .from('inventory_batches')
        .select('quantity_available, cost_price');

      const totalCOGS = allocations?.reduce(
        (sum, a) => sum + Number(a.quantity) * Number(a.cost_price_at_time), 0
      ) || 0;

      const grossProfit = totalRevenue - totalCOGS;
      const profitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

      const inventoryValue = batches?.reduce(
        (sum, b) => sum + Number(b.quantity_available) * Number(b.cost_price), 0
      ) || 0;

      return {
        totalRevenue,
        totalOrders,
        avgOrderValue,
        revenueGrowth,
        newCustomers,
        revenueChartData,
        categoryChartData,
        statusChartData,
        topProducts,
        lowStockProducts: products?.filter((p) => p.stock < 10) || [],
        // FIFO metrics
        totalCOGS,
        grossProfit,
        profitMargin,
        inventoryValue,
      };
    },
  });

  if (isLoading) {
    return (
      <AdminLayout title="Analytics" subtitle="Loading analytics data...">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Analytics" subtitle="Track your store performance">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold">₦{analyticsData?.totalRevenue.toLocaleString()}</p>
                <div className={`flex items-center gap-1 text-sm ${(analyticsData?.revenueGrowth || 0) >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {(analyticsData?.revenueGrowth || 0) >= 0 ? (
                    <ArrowUpRight className="h-4 w-4" />
                  ) : (
                    <ArrowDownRight className="h-4 w-4" />
                  )}
                  {Math.abs(analyticsData?.revenueGrowth || 0).toFixed(1)}% vs last week
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <NairaIcon className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Gross Profit</p>
                <p className="text-2xl font-bold">₦{Math.round(analyticsData?.grossProfit || 0).toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">
                  {(analyticsData?.profitMargin || 0).toFixed(1)}% margin
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                <PiggyBank className="h-6 w-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Cost of Goods Sold</p>
                <p className="text-2xl font-bold">₦{Math.round(analyticsData?.totalCOGS || 0).toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">FIFO-based</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
                <TrendingDown className="h-6 w-6 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Inventory Value</p>
                <p className="text-2xl font-bold">₦{Math.round(analyticsData?.inventoryValue || 0).toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">At cost price</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center">
                <Warehouse className="h-6 w-6 text-accent-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Orders</p>
                <p className="text-2xl font-bold">{analyticsData?.totalOrders}</p>
                <p className="text-sm text-muted-foreground">Last 30 days</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <ShoppingCart className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Order Value</p>
                <p className="text-2xl font-bold">₦{Math.round(analyticsData?.avgOrderValue || 0).toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Per transaction</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">New Customers</p>
                <p className="text-2xl font-bold">{analyticsData?.newCustomers}</p>
                <p className="text-sm text-muted-foreground">This month</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Low Stock Items</p>
                <p className="text-2xl font-bold">{analyticsData?.lowStockProducts?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Needs restocking</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center">
                <Package className="h-6 w-6 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
            <CardDescription>Daily revenue over the last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analyticsData?.revenueChartData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(32, 100%, 50%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(32, 100%, 50%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => [`₦${value.toLocaleString()}`, 'Revenue']}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="hsl(32, 100%, 50%)"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorRevenue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Order Status */}
        <Card>
          <CardHeader>
            <CardTitle>Order Status</CardTitle>
            <CardDescription>Distribution of order statuses</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analyticsData?.statusChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {analyticsData?.statusChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <Card>
          <CardHeader>
            <CardTitle>Top Products</CardTitle>
            <CardDescription>Best selling products by revenue</CardDescription>
          </CardHeader>
          <CardContent>
            {analyticsData?.topProducts && analyticsData.topProducts.length > 0 ? (
              <div className="space-y-4">
                {analyticsData.topProducts.map((product, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-medium text-sm">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.quantity} sold</p>
                      </div>
                    </div>
                    <span className="font-semibold">₦{product.revenue.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">No sales data yet</p>
            )}
          </CardContent>
        </Card>

        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Product Categories</CardTitle>
            <CardDescription>Number of products per category</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsData?.categoryChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" width={80} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="value" fill="hsl(32, 100%, 50%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
