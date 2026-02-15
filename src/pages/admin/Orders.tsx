import { useState } from 'react';
import { Search, Filter, MoreHorizontal, Eye, Truck, XCircle, Package, ChevronDown, ChevronUp, Trash2, CreditCard } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminOrders, useUpdateOrderStatus, useDeleteOrder, useUpdatePaymentStatus } from '@/hooks/useAdminOrders';
import { useBatchAllocationsForOrder, useOrderCOGS } from '@/hooks/useBatchAllocations';
import { useLogAdminAction } from '@/hooks/useAuditLog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { format } from 'date-fns';

const statusVariant: Record<string, 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'default'> = {
  pending: 'pending',
  processing: 'pending',
  paid: 'paid',
  shipped: 'shipped',
  delivered: 'delivered',
  cancelled: 'cancelled',
};

export default function AdminOrders() {
  const { data: orders = [], isLoading } = useAdminOrders();
  const updateStatus = useUpdateOrderStatus();
  const updatePaymentStatus = useUpdatePaymentStatus();
  const deleteOrder = useDeleteOrder();
  const logAction = useLogAdminAction();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<typeof orders[0] | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<typeof orders[0] | null>(null);

  const filteredOrders = orders.filter((order) => {
    const matchesSearch = 
      order.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customer?.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    const matchesPayment = paymentFilter === 'all' || order.payment_method === paymentFilter;
    return matchesSearch && matchesStatus && matchesPayment;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const order = orders.find(o => o.id === orderId);
    await updateStatus.mutateAsync({ id: orderId, status: newStatus });
    logAction('status_change', 'order', orderId, {
      order_number: order?.order_number,
      old_status: order?.status,
      new_status: newStatus,
    });
  };

  const handleConfirmPayment = async (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    await updatePaymentStatus.mutateAsync({ id: orderId, paymentStatus: 'paid' });
    logAction('payment_confirm', 'order', orderId, {
      order_number: order?.order_number,
      old_payment_status: order?.payment_status,
      new_payment_status: 'paid',
    });
  };

  const handleDeleteOrder = async () => {
    if (!orderToDelete) return;
    await deleteOrder.mutateAsync(orderToDelete.id);
    logAction('delete', 'order', orderToDelete.id, { order_number: orderToDelete.order_number });
    setOrderToDelete(null);
  };

  return (
    <AdminLayout title="Orders" subtitle="Manage customer orders">
      {/* Filters Bar */}
      <div className="bg-card rounded-2xl shadow-card mb-6">
        <div className="p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between border-b border-border">
          <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
            <div className="relative flex-1 md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search orders..." 
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select value={paymentFilter} onValueChange={setPaymentFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Payment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Payments</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="transfer">Transfer</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-muted-foreground">No orders found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary/50">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Order
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Total
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Items
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-foreground">{order.order_number}</p>
                        <p className="text-sm text-muted-foreground">{order.customer?.full_name}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-foreground">
                        ₦{Number(order.total).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Select 
                        value={order.status} 
                        onValueChange={(v) => handleStatusChange(order.id, v)}
                      >
                        <SelectTrigger className="w-[130px]">
                          <Badge variant={statusVariant[order.status] || 'default'} className="capitalize">
                            {order.status}
                          </Badge>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="processing">Processing</SelectItem>
                          <SelectItem value="shipped">Shipped</SelectItem>
                          <SelectItem value="delivered">Delivered</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Badge variant={order.payment_status === 'paid' ? 'success' : 'secondary'} className="gap-1">
                          <CreditCard className="h-3 w-3" />
                          {order.payment_status === 'paid' ? 'Paid' : 'Pending'}
                        </Badge>
                        <span className="text-sm text-muted-foreground capitalize">
                          ({order.payment_method || '-'})
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-muted-foreground">
                        {order.items.length} item{order.items.length > 1 ? 's' : ''}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-muted-foreground">{formatDate(order.created_at)}</span>
                    </td>
                    <td className="px-6 py-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={() => setSelectedOrder(order)}
                          >
                            <Eye className="h-4 w-4" /> View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={() => handleStatusChange(order.id, 'shipped')}
                          >
                            <Truck className="h-4 w-4" /> Mark Shipped
                          </DropdownMenuItem>
                          {order.payment_status !== 'paid' && (
                            <DropdownMenuItem 
                              className="gap-2 text-success"
                              onClick={() => handleConfirmPayment(order.id)}
                            >
                              <CreditCard className="h-4 w-4" /> Confirm Payment
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem 
                            className="gap-2 text-destructive"
                            onClick={() => handleStatusChange(order.id, 'cancelled')}
                          >
                            <XCircle className="h-4 w-4" /> Cancel Order
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="gap-2 text-destructive"
                            onClick={() => setOrderToDelete(order)}
                          >
                            <Trash2 className="h-4 w-4" /> Delete Order
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="p-4 border-t border-border flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {filteredOrders.length} of {orders.length} orders
          </p>
        </div>
      </div>

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order {selectedOrder?.order_number}</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <OrderDetailsContent 
              order={selectedOrder} 
              formatDate={formatDate}
              statusVariant={statusVariant}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!orderToDelete} onOpenChange={() => setOrderToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete order <strong>{orderToDelete?.order_number}</strong>? 
              This action cannot be undone and will permanently remove the order and all associated items.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteOrder}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}

// Separate component for order details to use hooks properly
function OrderDetailsContent({ 
  order, 
  formatDate,
  statusVariant 
}: { 
  order: NonNullable<ReturnType<typeof useAdminOrders>['data']>[0];
  formatDate: (date: string) => string;
  statusVariant: Record<string, 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'default'>;
}) {
  const { data: allocations = [], isLoading: allocLoading } = useBatchAllocationsForOrder(order.id);
  const { data: totalCOGS = 0 } = useOrderCOGS(order.id);
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  const toggleItem = (itemId: string) => {
    setExpandedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const getItemAllocations = (itemId: string) => {
    return allocations.find((a) => a.order_item_id === itemId);
  };

  const grossProfit = Number(order.total) - Number(order.delivery_fee) - totalCOGS;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Customer</p>
          <p className="font-medium">{order.customer?.full_name}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Status</p>
          <Badge variant={statusVariant[order.status] || 'default'} className="capitalize">
            {order.status}
          </Badge>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Payment Method</p>
          <p className="font-medium capitalize">{order.payment_method || '-'}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Date</p>
          <p className="font-medium">{formatDate(order.created_at)}</p>
        </div>
      </div>

      <div>
        <p className="text-sm text-muted-foreground mb-2">Items & Batch Allocations</p>
        <div className="space-y-2">
          {order.items.map((item) => {
            const itemAlloc = getItemAllocations(item.id);
            const hasAllocations = itemAlloc && itemAlloc.allocations.length > 0;
            const isExpanded = expandedItems[item.id];

            return (
              <Collapsible key={item.id} open={isExpanded} onOpenChange={() => toggleItem(item.id)}>
                <div className="bg-secondary/30 rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-3">
                      {item.product_image && (
                        <img src={item.product_image} alt="" className="w-10 h-10 rounded object-cover" />
                      )}
                      <div>
                        <p className="font-medium">{item.product_name}</p>
                        {item.variation && <p className="text-xs text-muted-foreground">{item.variation}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-medium">₦{Number(item.price).toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">x{item.quantity}</p>
                      </div>
                      {hasAllocations && (
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </Button>
                        </CollapsibleTrigger>
                      )}
                    </div>
                  </div>

                  <CollapsibleContent>
                    {allocLoading ? (
                      <div className="px-3 pb-3">
                        <Skeleton className="h-12 w-full" />
                      </div>
                    ) : hasAllocations ? (
                      <div className="px-3 pb-3 space-y-2">
                        <div className="text-xs font-medium text-muted-foreground flex items-center gap-1 mb-1">
                          <Package className="h-3 w-3" />
                          FIFO Batch Allocations
                        </div>
                        {itemAlloc.allocations.map((alloc, idx) => (
                          <div 
                            key={alloc.id} 
                            className="flex items-center justify-between bg-background/50 rounded px-3 py-2 text-sm"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">Batch #{idx + 1}</span>
                              {alloc.batch?.created_at && (
                                <span className="text-xs text-muted-foreground">
                                  ({format(new Date(alloc.batch.created_at), 'dd MMM yyyy')})
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-muted-foreground">
                                {alloc.quantity} × ₦{Number(alloc.cost_price_at_time).toLocaleString()}
                              </span>
                              <span className="font-medium">
                                ₦{(alloc.quantity * Number(alloc.cost_price_at_time)).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                        <div className="flex justify-between text-sm pt-1 border-t border-border/50">
                          <span className="text-muted-foreground">Item COGS</span>
                          <span className="font-medium text-warning">
                            ₦{itemAlloc.total_cost.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="px-3 pb-3 text-sm text-muted-foreground">
                        No batch allocation data available
                      </div>
                    )}
                  </CollapsibleContent>
                </div>
              </Collapsible>
            );
          })}
        </div>
      </div>

      <div className="border-t pt-4 space-y-1">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span>₦{Number(order.subtotal).toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Delivery</span>
          <span>₦{Number(order.delivery_fee).toLocaleString()}</span>
        </div>
        <div className="flex justify-between font-bold text-lg">
          <span>Total</span>
          <span className="text-primary">₦{Number(order.total).toLocaleString()}</span>
        </div>
        
        {totalCOGS > 0 && (
          <>
            <div className="border-t pt-2 mt-2" />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Cost of Goods (COGS)</span>
              <span className="text-warning">₦{totalCOGS.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span className="text-muted-foreground">Gross Profit</span>
              <span className={grossProfit >= 0 ? 'text-success' : 'text-destructive'}>
                ₦{grossProfit.toLocaleString()}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
