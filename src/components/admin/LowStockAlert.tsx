import { useState } from 'react';
import { AlertTriangle, Package, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLowStockProducts, useStoreSettings } from '@/hooks/useLowStockProducts';
import { useAddInventoryBatch } from '@/hooks/useInventoryBatches';
import { cn } from '@/lib/utils';

interface RestockProduct {
  id: string;
  name: string;
  stock: number;
}

export function LowStockAlert() {
  const { data: settings } = useStoreSettings();
  const threshold = settings?.low_stock_threshold ?? 10;
  const { data: products, isLoading } = useLowStockProducts(threshold);
  const addBatch = useAddInventoryBatch();

  const [restockProduct, setRestockProduct] = useState<RestockProduct | null>(null);
  const [quantity, setQuantity] = useState('');
  const [costPrice, setCostPrice] = useState('');

  const getStockSeverity = (stock: number) => {
    if (stock === 0) return 'destructive';
    if (stock <= 3) return 'destructive';
    if (stock <= threshold / 2) return 'warning';
    return 'secondary';
  };

  const getStockLabel = (stock: number) => {
    if (stock === 0) return 'Out of stock';
    return `${stock} left`;
  };

  const handleRestock = () => {
    if (!restockProduct || !quantity || !costPrice) return;

    addBatch.mutate(
      {
        productId: restockProduct.id,
        quantity: parseInt(quantity, 10),
        costPrice: parseFloat(costPrice),
      },
      {
        onSuccess: () => {
          setRestockProduct(null);
          setQuantity('');
          setCostPrice('');
        },
      }
    );
  };

  const openRestockDialog = (product: RestockProduct) => {
    setRestockProduct(product);
    setQuantity('');
    setCostPrice('');
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Low Stock Alert
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const lowStockCount = products?.length ?? 0;
  const outOfStockCount = products?.filter((p) => p.stock === 0).length ?? 0;

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <AlertTriangle
                className={cn(
                  'h-5 w-5',
                  lowStockCount > 0 ? 'text-warning' : 'text-muted-foreground'
                )}
              />
              Low Stock Alert
            </CardTitle>
            {lowStockCount > 0 && (
              <Badge variant="outline" className="text-xs">
                {lowStockCount} item{lowStockCount !== 1 ? 's' : ''}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Products with {threshold} or fewer units
          </p>
        </CardHeader>
        <CardContent>
          {lowStockCount === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <Package className="h-10 w-10 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">All products are well stocked!</p>
            </div>
          ) : (
            <>
              {outOfStockCount > 0 && (
                <div className="mb-3 p-2 rounded-lg bg-destructive/10 border border-destructive/20">
                  <p className="text-sm font-medium text-destructive flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    {outOfStockCount} product{outOfStockCount !== 1 ? 's' : ''} out of stock
                  </p>
                </div>
              )}
              <ScrollArea className="h-[200px] pr-3">
                <div className="space-y-2">
                  {products?.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <div className="h-10 w-10 rounded-md bg-muted overflow-hidden flex-shrink-0">
                        {product.images?.[0] ? (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center">
                            <Package className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.category}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={getStockSeverity(product.stock) as any}>
                          {getStockLabel(product.stock)}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs gap-1"
                          onClick={() => openRestockDialog(product)}
                        >
                          <Plus className="h-3 w-3" />
                          Restock
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!restockProduct} onOpenChange={(open) => !open && setRestockProduct(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Quick Restock</DialogTitle>
            <DialogDescription>
              Add inventory for <span className="font-medium">{restockProduct?.name}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                placeholder="Enter quantity"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="costPrice">Cost Price (₦)</Label>
              <Input
                id="costPrice"
                type="number"
                min="0"
                step="0.01"
                placeholder="Enter cost price per unit"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestockProduct(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleRestock}
              disabled={!quantity || !costPrice || addBatch.isPending}
            >
              {addBatch.isPending ? 'Adding...' : 'Add Stock'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
