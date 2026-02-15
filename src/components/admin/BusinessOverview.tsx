import { CreditCard, Clock, Store } from 'lucide-react';
import { NairaIcon } from '@/components/icons/NairaIcon';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminStats } from '@/hooks/useAdminOrders';

export function BusinessOverview() {
  const { data: stats, isLoading } = useAdminStats();

  const items = [
    {
      label: 'Total Sales',
      value: stats ? `₦${stats.totalSales.toLocaleString()}` : '₦0',
      icon: NairaIcon,
      color: 'bg-primary/10 text-primary',
    },
    {
      label: 'Total Settled',
      value: stats ? `₦${stats.totalSettled.toLocaleString()}` : '₦0',
      icon: CreditCard,
      color: 'bg-success/10 text-success',
    },
    {
      label: 'Total Owed',
      value: stats ? `₦${stats.totalOwed.toLocaleString()}` : '₦0',
      icon: Clock,
      color: 'bg-warning/10 text-warning-foreground',
    },
    {
      label: 'Offline Sales',
      value: stats ? `₦${stats.offlineSales.toLocaleString()}` : '₦0',
      icon: Store,
      color: 'bg-secondary text-secondary-foreground',
    },
  ];

  if (isLoading) {
    return (
      <div className="bg-card rounded-2xl p-6 shadow-card">
        <h3 className="text-lg font-semibold text-foreground mb-6">Business Overview</h3>
        <div className="grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-2xl p-6 shadow-card">
      <h3 className="text-lg font-semibold text-foreground mb-6">Business Overview</h3>
      <div className="grid grid-cols-2 gap-4">
        {items.map((item, i) => (
          <div
            key={i}
            className="flex items-center gap-4 p-4 rounded-xl bg-secondary/30"
          >
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color}`}>
              <item.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{item.label}</p>
              <p className="text-lg font-bold text-foreground">{item.value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
