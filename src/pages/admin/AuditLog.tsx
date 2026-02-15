import { useState } from 'react';
import { ScrollText, Search, Filter, User, Package, ShoppingCart, Settings, Shield, Warehouse, Clock } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuditLog, AuditLogEntry } from '@/hooks/useAuditLog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { format } from 'date-fns';

const entityIcons: Record<string, typeof Package> = {
  product: Package,
  order: ShoppingCart,
  inventory: Warehouse,
  inventory_batch: Warehouse,
  settings: Settings,
  user_role: Shield,
  customer: User,
};

const actionColors: Record<string, string> = {
  create: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  update: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  delete: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  status_change: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  restock: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400',
};

function getActionColor(action: string) {
  const key = Object.keys(actionColors).find((k) => action.toLowerCase().includes(k));
  return key ? actionColors[key] : 'bg-secondary text-secondary-foreground';
}

function LogRow({ entry }: { entry: AuditLogEntry }) {
  const Icon = entityIcons[entry.entity_type] || ScrollText;

  return (
    <div className="flex items-start gap-4 p-4 hover:bg-secondary/30 transition-colors border-b border-border last:border-b-0">
      <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-sm">{entry.admin_name || 'Unknown Admin'}</span>
          <Badge className={`text-xs font-normal ${getActionColor(entry.action)}`} variant="secondary">
            {entry.action}
          </Badge>
          <Badge variant="outline" className="text-xs capitalize">
            {entry.entity_type.replace('_', ' ')}
          </Badge>
        </div>
        {entry.details && (
          <p className="text-sm text-muted-foreground mt-1 truncate">
            {formatDetails(entry)}
          </p>
        )}
        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          {format(new Date(entry.created_at), 'MMM d, yyyy · h:mm a')}
        </div>
      </div>
    </div>
  );
}

function formatDetails(entry: AuditLogEntry): string {
  const d = entry.details;
  if (!d) return '';

  if (d.product_name) return `Product: ${d.product_name}`;
  if (d.order_number) return `Order: ${d.order_number}`;
  if (d.old_status && d.new_status) return `Status: ${d.old_status} → ${d.new_status}`;
  if (d.target_email) return `User: ${d.target_email}`;
  if (d.quantity) return `Quantity: ${d.quantity}`;

  return JSON.stringify(d).slice(0, 100);
}

export default function AuditLog() {
  const [entityFilter, setEntityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: logs = [], isLoading } = useAuditLog({
    entityType: entityFilter,
  });

  const filteredLogs = logs.filter((log) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      log.admin_name?.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q) ||
      log.entity_type.toLowerCase().includes(q) ||
      JSON.stringify(log.details || {}).toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout title="Audit Log" subtitle="Track all admin actions">
      <div className="bg-card rounded-2xl shadow-card">
        {/* Filters */}
        <div className="p-4 flex flex-col md:flex-row gap-4 items-start md:items-center border-b border-border">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search logs..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={entityFilter} onValueChange={setEntityFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="product">Products</SelectItem>
              <SelectItem value="order">Orders</SelectItem>
              <SelectItem value="inventory">Inventory</SelectItem>
              <SelectItem value="inventory_batch">Inventory Batches</SelectItem>
              <SelectItem value="settings">Settings</SelectItem>
              <SelectItem value="user_role">User Roles</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Log List */}
        {isLoading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center">
            <ScrollText className="h-10 w-10 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-muted-foreground">No audit logs found</p>
          </div>
        ) : (
          <div className="max-h-[70vh] overflow-y-auto">
            {filteredLogs.map((entry) => (
              <LogRow key={entry.id} entry={entry} />
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Showing {filteredLogs.length} of {logs.length} entries
          </p>
        </div>
      </div>
    </AdminLayout>
  );
}
