import { ShoppingCart, Package, Users, Wallet } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatCard } from '@/components/admin/StatCard';
import { SalesChart } from '@/components/admin/SalesChart';
import { RecentOrdersTable } from '@/components/admin/RecentOrdersTable';
import { BusinessOverview } from '@/components/admin/BusinessOverview';
import { InventoryCategoryBreakdown } from '@/components/admin/InventoryCategoryBreakdown';
import { LowStockAlert } from '@/components/admin/LowStockAlert';
import { useAdminStats } from '@/hooks/useAdminOrders';
import { useInventoryStats } from '@/hooks/useInventoryBatches';

export default function AdminDashboard() {
  const { data: stats, isLoading } = useAdminStats();
  const { data: inventoryStats, isLoading: inventoryLoading } = useInventoryStats();

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `₦${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `₦${(value / 1000).toFixed(0)}K`;
    }
    return `₦${value.toLocaleString()}`;
  };

  return (
    <AdminLayout title="Dashboard" subtitle="Welcome back, Admin">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6">
        <StatCard
          title="Total Orders"
          value={isLoading ? '...' : (stats?.totalOrders || 0).toLocaleString()}
          icon={ShoppingCart}
          variant="primary"
        />
        <StatCard
          title="Products Sold"
          value={isLoading ? '...' : (stats?.productsSold || 0).toLocaleString()}
          icon={Package}
        />
        <StatCard
          title="New Customers"
          value={isLoading ? '...' : (stats?.newCustomers || 0).toLocaleString()}
          icon={Users}
          variant="success"
        />
        <StatCard
          title="Inventory Value"
          value={inventoryLoading ? '...' : formatCurrency(inventoryStats?.inventoryValue || 0)}
          icon={Wallet}
          variant="warning"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* Left Column - Sales Chart */}
        <div className="xl:col-span-2">
          <SalesChart />
        </div>
        
        {/* Right Column - Business Overview */}
        <BusinessOverview />
      </div>

      {/* Secondary Row - Recent Orders + Inventory */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* Recent Orders - Takes more space */}
        <div className="xl:col-span-2">
          <RecentOrdersTable />
        </div>
        
        {/* Inventory Category Breakdown */}
        <InventoryCategoryBreakdown />
      </div>

      {/* Low Stock Alert - Full width for visibility */}
      <LowStockAlert />
    </AdminLayout>
  );
}
