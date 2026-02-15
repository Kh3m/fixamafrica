import { useState, useMemo } from 'react';
import { Plus, Search, Filter, MoreHorizontal, Edit2, Trash2, Eye, Package, ShoppingBag, AlertCircle, PackagePlus, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { NairaIcon } from '@/components/icons/NairaIcon';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/admin/StatCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, useCategories } from '@/hooks/useProducts';
import { useLogAdminAction } from '@/hooks/useAuditLog';
import { useAdminStats } from '@/hooks/useAdminOrders';
import { useAddInventoryBatch } from '@/hooks/useInventoryBatches';
import { Product, ProductSpecification } from '@/types/database';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { SpecificationsEditor } from '@/components/admin/SpecificationsEditor';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

type SortField = 'name' | 'price' | 'stock' | 'margin';
type SortDirection = 'asc' | 'desc';

// Helper to calculate margin for a product
const calculateMargin = (product: Product): number | null => {
  const cost = product.cost_price || 0;
  const selling = product.original_price || product.price;
  if (cost <= 0 || selling <= 0) return null;
  return ((selling - cost) / selling) * 100;
};

export default function AdminProducts() {
  const { data: products = [], isLoading } = useProducts();
  const { data: categories = [] } = useCategories();
  const { data: stats } = useAdminStats();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const addInventoryBatch = useAddInventoryBatch();
  const logAction = useLogAdminAction();

  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  // Sorting state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  
  // Restock dialog state
  const [restockDialogOpen, setRestockDialogOpen] = useState(false);
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockFormData, setRestockFormData] = useState({
    quantity: '',
    costPrice: '',
  });
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    cost_price: '',
    selling_price: '',
    discounted_price: '',
    category: '',
    collection: 'General',
    stock: '',
    status: 'active' as 'active' | 'draft' | 'archived',
    variations: '',
  });
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [specifications, setSpecifications] = useState<ProductSpecification[]>([]);

  const toggleProduct = (id: string) => {
    setSelectedProducts((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    setSelectedProducts((prev) =>
      prev.length === products.length ? [] : products.map((p) => p.id)
    );
  };

  // Handle sort toggle
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        // Reset sort
        setSortField(null);
        setSortDirection('asc');
      }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Filtered and sorted products
  const sortedProducts = useMemo(() => {
    let filtered = products.filter((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (sortField) {
      filtered = [...filtered].sort((a, b) => {
        let comparison = 0;
        switch (sortField) {
          case 'name':
            comparison = a.name.localeCompare(b.name);
            break;
          case 'price':
            comparison = a.price - b.price;
            break;
          case 'stock':
            comparison = a.stock - b.stock;
            break;
          case 'margin':
            const marginA = calculateMargin(a) ?? -Infinity;
            const marginB = calculateMargin(b) ?? -Infinity;
            comparison = marginA - marginB;
            break;
        }
        return sortDirection === 'asc' ? comparison : -comparison;
      });
    }

    return filtered;
  }, [products, searchQuery, sortField, sortDirection]);

  const totalRetailValue = stats?.totalRetailValue || 0;
  const inventoryValue = stats?.inventoryValue || 0;
  const productsSold = stats?.productsSold || 0;
  const outOfStock = stats?.outOfStock || 0;

  const openCreateDialog = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      description: '',
      cost_price: '',
      selling_price: '',
      discounted_price: '',
      category: categories[0]?.name || '',
      collection: 'General',
      stock: '',
      status: 'active',
      variations: '',
    });
    setUploadedImages([]);
    setSpecifications([]);
    setDialogOpen(true);
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    // Reverse compute: if original_price exists, it's the selling price and price is discounted
    // Otherwise, price is the selling price with no discount
    const hasDiscount = product.original_price !== null && product.original_price > 0;
    setFormData({
      name: product.name,
      description: product.description,
      cost_price: product.cost_price?.toString() || '',
      selling_price: hasDiscount ? product.original_price!.toString() : product.price.toString(),
      discounted_price: hasDiscount ? product.price.toString() : '',
      category: product.category,
      collection: product.collection,
      stock: product.stock.toString(),
      status: product.status,
      variations: product.variations?.join(', ') || '',
    });
    setUploadedImages(product.images || []);
    setSpecifications(product.specifications || []);
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    const validSpecs = specifications.filter(s => s.key.trim() && s.value.trim());
    const costPrice = parseFloat(formData.cost_price) || 0;
    const sellingPrice = parseFloat(formData.selling_price);
    const discountedPrice = formData.discounted_price ? parseFloat(formData.discounted_price) : null;
    
    // If discounted price is set, price = discounted, original_price = selling
    // Otherwise, price = selling, original_price = null
    const productData = {
      name: formData.name,
      description: formData.description,
      cost_price: costPrice,
      price: discountedPrice !== null ? discountedPrice : sellingPrice,
      original_price: discountedPrice !== null ? sellingPrice : null,
      category: formData.category,
      collection: formData.collection,
      stock: parseInt(formData.stock) || 0,
      status: formData.status,
      images: uploadedImages,
      variations: formData.variations ? formData.variations.split(',').map((s) => s.trim()).filter(Boolean) : null,
      specifications: validSpecs.length > 0 ? validSpecs : null,
      rating: editingProduct?.rating || 0,
      reviews_count: editingProduct?.reviews_count || 0,
    };

    if (editingProduct) {
      await updateProduct.mutateAsync({ id: editingProduct.id, ...productData });
      logAction('update', 'product', editingProduct.id, { product_name: formData.name });
    } else {
      const created = await createProduct.mutateAsync(productData);
      logAction('create', 'product', created?.id, { product_name: formData.name });
    }
    setDialogOpen(false);
  };

  const handleDelete = async () => {
    if (productToDelete) {
      const product = products.find(p => p.id === productToDelete);
      await deleteProduct.mutateAsync(productToDelete);
      logAction('delete', 'product', productToDelete, { product_name: product?.name });
      setDeleteDialogOpen(false);
      setProductToDelete(null);
    }
  };

  const openRestockDialog = (product: Product) => {
    setRestockProduct(product);
    // Default cost price to the product's cost price
    setRestockFormData({ quantity: '', costPrice: product.cost_price?.toString() || '' });
    setRestockDialogOpen(true);
  };

  const handleRestockSubmit = async () => {
    if (!restockProduct || !restockFormData.quantity || !restockFormData.costPrice) return;
    
    await addInventoryBatch.mutateAsync({
      productId: restockProduct.id,
      quantity: parseInt(restockFormData.quantity),
      costPrice: parseFloat(restockFormData.costPrice),
    });
    logAction('restock', 'inventory', restockProduct.id, {
      product_name: restockProduct.name,
      quantity: parseInt(restockFormData.quantity),
      cost_price: parseFloat(restockFormData.costPrice),
    });
    
    setRestockDialogOpen(false);
    setRestockProduct(null);
    setRestockFormData({ quantity: '', costPrice: '' });
  };

  return (
    <AdminLayout title="Products" subtitle="Manage your product catalog">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatCard
          title="Total Retail Value"
          value={`₦${totalRetailValue.toLocaleString()}`}
          icon={NairaIcon}
          variant="primary"
        />
        <StatCard
          title="Inventory Value"
          value={`₦${inventoryValue.toLocaleString()}`}
          icon={Package}
        />
        <StatCard
          title="Products Sold"
          value={productsSold.toLocaleString()}
          icon={ShoppingBag}
          variant="success"
        />
        <StatCard
          title="Out of Stock"
          value={outOfStock}
          icon={AlertCircle}
          variant="warning"
        />
      </div>

      {/* Actions Bar */}
      <div className="bg-card rounded-2xl shadow-card mb-6">
        <div className="p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between border-b border-border">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search products..." 
                className="pl-10" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
          <Button className="gap-2 w-full md:w-auto" onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-muted-foreground mb-4">No products found</p>
            <Button onClick={openCreateDialog}>Add Your First Product</Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary/50">
                <tr>
                  <th className="px-6 py-3 text-left">
                    <Checkbox
                      checked={selectedProducts.length === products.length && products.length > 0}
                      onCheckedChange={toggleAll}
                    />
                  </th>
                  <th 
                    className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center gap-1">
                      Product
                      {sortField === 'name' ? (
                        sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                      )}
                    </div>
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Collection
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Variations
                  </th>
                  <th 
                    className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => handleSort('stock')}
                  >
                    <div className="flex items-center gap-1">
                      In Stock
                      {sortField === 'stock' ? (
                        sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                      )}
                    </div>
                  </th>
                  <th 
                    className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => handleSort('price')}
                  >
                    <div className="flex items-center gap-1">
                      Price
                      {sortField === 'price' ? (
                        sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                      )}
                    </div>
                  </th>
                  <th 
                    className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => handleSort('margin')}
                  >
                    <div className="flex items-center gap-1">
                      Margin
                      {sortField === 'margin' ? (
                        sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                      )}
                    </div>
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sortedProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="px-6 py-4">
                      <Checkbox
                        checked={selectedProducts.includes(product.id)}
                        onCheckedChange={() => toggleProduct(product.id)}
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images[0] || 'https://placehold.co/48x48?text=No+Image'}
                          alt={product.name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                        <div>
                          <p className="font-medium text-foreground">{product.name}</p>
                          <p className="text-sm text-muted-foreground">{product.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {product.collection}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {product.variations?.length || '-'}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`font-medium ${
                          product.stock === 0
                            ? 'text-destructive'
                            : product.stock < 50
                            ? 'text-warning-foreground'
                            : 'text-foreground'
                        }`}
                      >
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-foreground">
                      ₦{product.price.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      {(() => {
                        const cost = product.cost_price || 0;
                        const selling = product.original_price || product.price;
                        if (cost <= 0 || selling <= 0) {
                          return <span className="text-muted-foreground">—</span>;
                        }
                        const margin = ((selling - cost) / selling) * 100;
                        const isNegative = margin < 0;
                        return (
                          <span className={`font-medium ${isNegative ? 'text-destructive' : margin < 20 ? 'text-warning-foreground' : 'text-success'}`}>
                            {margin.toFixed(1)}%
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        variant={product.status === 'active' ? 'success' : 'secondary'}
                        className="capitalize"
                      >
                        {product.status}
                      </Badge>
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
                            asChild
                          >
                            <a href={`/product/${product.id}`} target="_blank" rel="noopener noreferrer">
                              <Eye className="h-4 w-4" /> View in Store
                            </a>
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={() => openEditDialog(product)}
                          >
                            <Edit2 className="h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={() => openRestockDialog(product)}
                          >
                            <PackagePlus className="h-4 w-4" /> Quick Restock
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="gap-2 text-destructive"
                            onClick={() => {
                              setProductToDelete(product.id);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4" /> Delete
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
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-2">
                <Label>Product Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter product name"
                />
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter product description"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Cost Price (₦)</Label>
                <Input
                  type="number"
                  value={formData.cost_price}
                  onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                  placeholder="0"
                />
                <p className="text-xs text-muted-foreground">Your purchase/production cost</p>
              </div>
              <div className="space-y-2">
                <Label>Selling Price (₦)</Label>
                <Input
                  type="number"
                  value={formData.selling_price}
                  onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                  placeholder="0"
                />
                <p className="text-xs text-muted-foreground">Regular price shown to customers</p>
              </div>
              <div className="space-y-2">
                <Label>Discounted Price (₦) - Optional</Label>
                <Input
                  type="number"
                  value={formData.discounted_price}
                  onChange={(e) => setFormData({ ...formData, discounted_price: e.target.value })}
                  placeholder="Leave empty if no discount"
                />
                <p className="text-xs text-muted-foreground">If set, this becomes the sale price</p>
              </div>
              <div className="space-y-2">
                <Label>Profit Margin</Label>
                <div className="h-10 px-3 py-2 rounded-md border border-input bg-muted/50 flex items-center">
                  {(() => {
                    const cost = parseFloat(formData.cost_price) || 0;
                    const selling = parseFloat(formData.selling_price) || 0;
                    if (cost <= 0 || selling <= 0) {
                      return <span className="text-muted-foreground text-sm">Enter prices to calculate</span>;
                    }
                    const margin = ((selling - cost) / selling) * 100;
                    const isNegative = margin < 0;
                    return (
                      <span className={`font-medium ${isNegative ? 'text-destructive' : margin < 20 ? 'text-warning-foreground' : 'text-success'}`}>
                        {margin.toFixed(1)}%
                      </span>
                    );
                  })()}
                </div>
                <p className="text-xs text-muted-foreground">Based on cost vs selling price</p>
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(v) => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Collection</Label>
                <Input
                  value={formData.collection}
                  onChange={(e) => setFormData({ ...formData, collection: e.target.value })}
                  placeholder="General"
                />
              </div>
              <div className="space-y-2">
                <Label>Stock</Label>
                <Input
                  type="number"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={(v: 'active' | 'draft' | 'archived') => setFormData({ ...formData, status: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Product Images</Label>
                <ImageUpload
                  images={uploadedImages}
                  onImagesChange={setUploadedImages}
                  maxImages={5}
                />
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Variations (comma-separated) - Optional</Label>
                <Input
                  value={formData.variations}
                  onChange={(e) => setFormData({ ...formData, variations: e.target.value })}
                  placeholder="Small, Medium, Large"
                />
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Specifications - Optional</Label>
                <SpecificationsEditor
                  specifications={specifications}
                  onChange={setSpecifications}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSubmit}
                disabled={!formData.name || !formData.description || !formData.selling_price || !formData.category || createProduct.isPending || updateProduct.isPending}
              >
                {createProduct.isPending || updateProduct.isPending ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this product from your catalog.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Quick Restock Dialog */}
      <Dialog open={restockDialogOpen} onOpenChange={setRestockDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Quick Restock</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {restockProduct && (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <img
                  src={restockProduct.images[0] || 'https://placehold.co/48x48?text=No+Image'}
                  alt={restockProduct.name}
                  className="w-12 h-12 rounded-lg object-cover"
                />
                <div>
                  <p className="font-medium">{restockProduct.name}</p>
                  <p className="text-sm text-muted-foreground">Current stock: {restockProduct.stock} units</p>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="restockQty">Quantity to Add</Label>
              <Input
                id="restockQty"
                type="number"
                placeholder="Enter quantity"
                value={restockFormData.quantity}
                onChange={(e) => setRestockFormData({ ...restockFormData, quantity: e.target.value })}
                min="1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="restockCost">Cost Price (per unit)</Label>
              <Input
                id="restockCost"
                type="number"
                placeholder="Enter cost price"
                value={restockFormData.costPrice}
                onChange={(e) => setRestockFormData({ ...restockFormData, costPrice: e.target.value })}
                min="0"
                step="0.01"
              />
              <p className="text-xs text-muted-foreground">
                This is your purchase cost, used for profit calculations.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRestockDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleRestockSubmit}
              disabled={!restockFormData.quantity || !restockFormData.costPrice || addInventoryBatch.isPending}
            >
              {addInventoryBatch.isPending ? 'Adding...' : 'Add Stock'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
