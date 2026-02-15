import { useQuery } from '@tanstack/react-query';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';

export function SalesChart() {
  const { data: salesData = [], isLoading } = useQuery({
    queryKey: ['sales-chart-data'],
    queryFn: async () => {
      const today = new Date();
      const monthsData = [];

      // Get data for the last 12 months
      for (let i = 11; i >= 0; i--) {
        const monthDate = subMonths(today, i);
        const monthStart = startOfMonth(monthDate);
        const monthEnd = endOfMonth(monthDate);

        const { data: orders } = await supabase
          .from('orders')
          .select('total, payment_method')
          .gte('created_at', monthStart.toISOString())
          .lte('created_at', monthEnd.toISOString());

        // Calculate online (card payments) vs offline (bank transfer, cash on delivery)
        let online = 0;
        let offline = 0;

        orders?.forEach((order) => {
          const amount = Number(order.total);
          if (order.payment_method === 'flutterwave') {
            online += amount;
          } else {
            offline += amount;
          }
        });

        monthsData.push({
          month: format(monthDate, 'MMM'),
          online,
          offline,
        });
      }

      return monthsData;
    },
  });
  if (isLoading) {
    return (
      <div className="bg-card rounded-2xl p-6 shadow-card">
        <div className="flex items-center justify-center h-80">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-2xl p-6 shadow-card">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Sales Analytics</h3>
          <p className="text-sm text-muted-foreground">Online vs Offline Sales</p>
        </div>
        <select className="text-sm border border-border rounded-lg px-3 py-2 bg-background">
          <option>This Year</option>
          <option>Last Year</option>
          <option>Last 6 Months</option>
        </select>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={salesData}>
            <defs>
              <linearGradient id="onlineGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(32, 100%, 50%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(32, 100%, 50%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="offlineGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(215, 20%, 65%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(215, 20%, 65%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickFormatter={(value) => `₦${value / 1000}k`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.75rem',
                boxShadow: 'var(--shadow-lg)',
              }}
              formatter={(value: number) => [`₦${value.toLocaleString()}`, '']}
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="online"
              name="Online Sales"
              stroke="hsl(32, 100%, 50%)"
              strokeWidth={2}
              fill="url(#onlineGradient)"
            />
            <Area
              type="monotone"
              dataKey="offline"
              name="Offline Sales"
              stroke="hsl(215, 20%, 65%)"
              strokeWidth={2}
              fill="url(#offlineGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
