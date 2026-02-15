import { ShoppingCart, ArrowRight, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface AddToCartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productName: string;
  productImage?: string;
  quantity: number;
  price: number;
}

export function AddToCartDialog({
  open,
  onOpenChange,
  productName,
  productImage,
  quantity,
  price,
}: AddToCartDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-success">
            <ShoppingCart className="h-5 w-5" />
            Added to Cart!
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-4 py-4">
          {productImage && (
            <img
              src={productImage}
              alt={productName}
              className="w-16 h-16 rounded-lg object-cover"
            />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-foreground line-clamp-2">{productName}</p>
            <p className="text-sm text-muted-foreground">Qty: {quantity}</p>
            <p className="font-semibold text-primary">₦{(price * quantity).toLocaleString()}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="outline"
            className="flex-1 gap-2"
            onClick={() => onOpenChange(false)}
          >
            <ShoppingBag className="h-4 w-4" />
            Continue Shopping
          </Button>
          <Link to="/cart" className="flex-1" onClick={() => onOpenChange(false)}>
            <Button className="w-full gap-2">
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
