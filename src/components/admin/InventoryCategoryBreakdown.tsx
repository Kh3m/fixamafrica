import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCategoryInventoryBreakdown, useTotalInventoryValue } from '@/hooks/useInventoryStats';
import { Skeleton } from '@/components/ui/skeleton';

const COLORS = [
  'hsl(var(--primary))',
  'hsl(142 76% 36%)', // Green
  'hsl(221 83% 53%)', // Blue
  'hsl(262 83% 58%)', // Purple
  'hsl(47 96% 53%)',  // Yellow
  'hsl(349 89% 60%)', // Pink
];

export function InventoryCategoryBreakdown() {
  const { data: breakdown, isLoading: breakdownLoading } = useCategoryInventoryBreakdown();
  const { data: totalValue, isLoading: totalLoading } = useTotalInventoryValue();

  const isLoading = breakdownLoading || totalLoading;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (isLoading) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Inventory Value by Category</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[250px] w-full" />
        </CardContent>
      </Card>
    );
  }

  const chartData = breakdown?.map((item) => ({
    name: item.category,
    value: item.value,
    itemCount: item.itemCount,
  })) || [];

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Inventory Value by Category</CardTitle>
        <p className="text-2xl font-bold text-primary">
          {formatCurrency(totalValue || 0)}
        </p>
        <p className="text-sm text-muted-foreground">Total Inventory Value</p>
      </CardHeader>
      <CardContent>
        {chartData.length > 0 ? (
          <>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {chartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{
                      background: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {chartData.map((item, index) => (
                <div key={item.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span>{item.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-medium">{formatCurrency(item.value)}</span>
                    <span className="text-muted-foreground ml-2">({item.itemCount} items)</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-center text-muted-foreground py-8">No inventory data available</p>
        )}
      </CardContent>
    </Card>
  );
}
