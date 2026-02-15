import { useState } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { StatCard } from '@/components/admin/StatCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Warehouse,
  Package,
  Layers,
  Plus,
  Search,
  Pencil,
  Trash2,
} from 'lucide-react';
import { NairaIcon } from '@/components/icons/NairaIcon';
import { format } from 'date-fns';
import { useProducts } from '@/hooks/useProducts';
import {
  useInventoryBatchesWithProducts,
  useAddInventoryBatch,
  useUpdateInventoryBatch,
  useInventoryStats,
  useDeleteInventoryBatch,
  InventoryBatch,
} from '@/hooks/useInventoryBatches';
import { useLogAdminAction } from '@/hooks/useAuditLog';

export default function AdminInventory() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<InventoryBatch | null>(null);
  
  // Form state for add dialog
  const [addFormData, setAddFormData] = useState({
    productId: '',
    quantity: '',
    costPrice: '',
  });
  
  // Form state for edit dialog
  const [editFormData, setEditFormData] = useState({
    quantity: '',
    costPrice: '',
  });

  const { data: batches, isLoading: batchesLoading } = useInventoryBatchesWithProducts();
  const { data: stats, isLoading: statsLoading } = useInventoryStats();
  const { data: products } = useProducts();
  const addBatch = useAddInventoryBatch();
  const updateBatch = useUpdateInventoryBatch();
  const deleteBatch = useDeleteInventoryBatch();
  const logAction = useLogAdminAction();

  // Filter batches by search query
  const filteredBatches = batches?.filter((batch) =>
    batch.product?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  // Group batches by product for display
  const groupedBatches = filteredBatches.reduce((acc, batch) => {
    const productId = batch.product_id;
    if (!acc[productId]) {
      acc[productId] = {
        productName: batch.product?.name || 'Unknown Product',
        productPrice: batch.product?.price || 0,
        batches: [],
      };
    }
    acc[productId].batches.push(batch);
    return acc;
  }, {} as Record<string, { productName: string; productPrice: number; batches: InventoryBatch[] }>);

  const handleAddSubmit = async () => {
    if (!addFormData.productId || !addFormData.quantity || !addFormData.costPrice) return;
    
    const product = products?.find(p => p.id === addFormData.productId);
    await addBatch.mutateAsync({
      productId: addFormData.productId,
      quantity: parseInt(addFormData.quantity),
      costPrice: parseFloat(addFormData.costPrice),
    });
    logAction('create', 'inventory_batch', addFormData.productId, {
      product_name: product?.name,
      quantity: parseInt(addFormData.quantity),
      cost_price: parseFloat(addFormData.costPrice),
    });
    
    setIsAddDialogOpen(false);
    setAddFormData({ productId: '', quantity: '', costPrice: '' });
  };

  const handleEditSubmit = async () => {
    if (!selectedBatch) return;
    
    await updateBatch.mutateAsync({
      id: selectedBatch.id,
      quantity: editFormData.quantity ? parseInt(editFormData.quantity) : undefined,
      costPrice: editFormData.costPrice ? parseFloat(editFormData.costPrice) : undefined,
    });
    logAction('update', 'inventory_batch', selectedBatch.id, {
      product_name: selectedBatch.product?.name,
      old_quantity: selectedBatch.quantity_available,
      new_quantity: editFormData.quantity ? parseInt(editFormData.quantity) : selectedBatch.quantity_available,
      old_cost_price: selectedBatch.cost_price,
      new_cost_price: editFormData.costPrice ? parseFloat(editFormData.costPrice) : selectedBatch.cost_price,
    });
    
    setIsEditDialogOpen(false);
    setSelectedBatch(null);
    setEditFormData({ quantity: '', costPrice: '' });
  };

  const handleDeleteConfirm = async () => {
    if (!selectedBatch) return;
    
    await deleteBatch.mutateAsync(selectedBatch.id);
    logAction('delete', 'inventory_batch', selectedBatch.id, {
      product_name: selectedBatch.product?.name,
      quantity_removed: selectedBatch.quantity_available,
      cost_price: selectedBatch.cost_price,
    });
    
    setIsDeleteDialogOpen(false);
    setSelectedBatch(null);
  };

  const openEditDialog = (batch: InventoryBatch) => {
    setSelectedBatch(batch);
    setEditFormData({
      quantity: batch.quantity_available.toString(),
      costPrice: batch.cost_price.toString(),
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (batch: InventoryBatch) => {
    setSelectedBatch(batch);
    setIsDeleteDialogOpen(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const uniqueProductsCount = Object.keys(groupedBatches).length;

  return (
    <AdminLayout title="Inventory Management" subtitle="Manage stock batches using FIFO (First-In, First-Out) method">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statsLoading ? (
            <>
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-32" />
              ))}
            </>
          ) : (
            <>
              <StatCard
                title="Active Batches"
                value={stats?.activeBatches || 0}
                icon={Layers}
              />
              <StatCard
                title="Total Units"
                value={stats?.totalUnits || 0}
                icon={Package}
              />
              <StatCard
                title="Inventory Value"
                value={formatCurrency(stats?.inventoryValue || 0)}
                icon={NairaIcon}
              />
              <StatCard
                title="Products in Stock"
                value={uniqueProductsCount}
                icon={Warehouse}
              />
            </>
          )}
        </div>

        {/* Search and Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by product name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Stock Batch
          </Button>
        </div>

        {/* Batches Table */}
        <div className="bg-card rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Batch Date</TableHead>
                <TableHead className="text-right">Cost Price</TableHead>
                <TableHead className="text-right">Qty Available</TableHead>
                <TableHead className="text-right">Batch Value</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batchesLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  </TableRow>
                ))
              ) : filteredBatches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    {searchQuery ? 'No batches found matching your search.' : 'No inventory batches yet. Add your first stock batch!'}
                  </TableCell>
                </TableRow>
              ) : (
                filteredBatches.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell>
                      <div className="font-medium">{batch.product?.name || 'Unknown'}</div>
                      <div className="text-sm text-muted-foreground">
                        Sells at {formatCurrency(batch.product?.price || 0)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>{format(new Date(batch.created_at), 'MMM dd, yyyy')}</div>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(batch.created_at), 'HH:mm')}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(Number(batch.cost_price))}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant={batch.quantity_available > 10 ? 'default' : batch.quantity_available > 0 ? 'secondary' : 'destructive'}>
                        {batch.quantity_available} units
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(batch.quantity_available * Number(batch.cost_price))}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(batch)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDeleteDialog(batch)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Add Stock Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Stock Batch</DialogTitle>
              <DialogDescription>
                Add a new inventory batch for a product. The oldest batches are sold first (FIFO).
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="product">Product</Label>
                <Select
                  value={addFormData.productId}
                  onValueChange={(value) => setAddFormData({ ...addFormData, productId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products?.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  placeholder="Enter quantity"
                  value={addFormData.quantity}
                  onChange={(e) => setAddFormData({ ...addFormData, quantity: e.target.value })}
                  min="1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="costPrice">Cost Price (per unit)</Label>
                <Input
                  id="costPrice"
                  type="number"
                  placeholder="Enter cost price"
                  value={addFormData.costPrice}
                  onChange={(e) => setAddFormData({ ...addFormData, costPrice: e.target.value })}
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAddSubmit}
                disabled={!addFormData.productId || !addFormData.quantity || !addFormData.costPrice || addBatch.isPending}
              >
                {addBatch.isPending ? 'Adding...' : 'Add Batch'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Batch Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Batch</DialogTitle>
              <DialogDescription>
                Update the quantity or cost price for this batch.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="p-3 bg-muted rounded-lg">
                <div className="font-medium">{selectedBatch?.product?.name}</div>
                <div className="text-sm text-muted-foreground">
                  Created: {selectedBatch?.created_at ? format(new Date(selectedBatch.created_at), 'MMM dd, yyyy HH:mm') : ''}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="editQuantity">Quantity Available</Label>
                <Input
                  id="editQuantity"
                  type="number"
                  value={editFormData.quantity}
                  onChange={(e) => setEditFormData({ ...editFormData, quantity: e.target.value })}
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editCostPrice">Cost Price (per unit)</Label>
                <Input
                  id="editCostPrice"
                  type="number"
                  value={editFormData.costPrice}
                  onChange={(e) => setEditFormData({ ...editFormData, costPrice: e.target.value })}
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleEditSubmit} disabled={updateBatch.isPending}>
                {updateBatch.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Batch</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this batch? This will remove {selectedBatch?.quantity_available} units from inventory.
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteBatch.isPending ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}
