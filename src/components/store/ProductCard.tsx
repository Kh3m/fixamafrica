import { useState } from 'react';
import { Heart, ShoppingCart, Star, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Product } from '@/types/database';
import { useCart } from '@/contexts/CartContext';
import { toast } from '@/hooks/use-toast';
import { AddToCartDialog } from '@/components/store/AddToCartDialog';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const [showCartDialog, setShowCartDialog] = useState(false);
  
  const discount = product.original_price
    ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
    : 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock === 0) return;
    
    const added = addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      images: product.images,
      category: product.category,
      stock: product.stock,
    }, 1, product.variations?.[0]);
    if (added) {
      setShowCartDialog(true);
    }
  };

  const productImage = product.images.length > 0 
    ? product.images[0] 
    : 'https://placehold.co/400x400?text=No+Image';

  return (
    <>
    <Link to={`/product/${product.id}`} className="group block">
      <div className="relative bg-card rounded-2xl overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-500 hover:-translate-y-2 card-shine">
        {/* Image container */}
        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-secondary/50 to-secondary/30">
          <img
            src={productImage}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
          
          {/* Gradient overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
            {discount > 0 && (
              <Badge className="bg-primary text-primary-foreground font-bold px-2.5 py-1 shadow-lg">
                -{discount}%
              </Badge>
            )}
            {product.stock === 0 && (
              <Badge variant="destructive" className="shadow-lg">Out of Stock</Badge>
            )}
            {product.stock > 0 && product.stock <= 5 && (
              <Badge className="bg-warning text-warning-foreground shadow-lg">
                Only {product.stock} left
              </Badge>
            )}
          </div>

          {/* Quick action buttons */}
          <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-2 group-hover:translate-x-0 z-10">
            <Button 
              size="icon" 
              variant="secondary" 
              className="rounded-full shadow-lg bg-white/90 hover:bg-white hover:text-primary w-10 h-10"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toast({ title: 'Added to wishlist' });
              }}
            >
              <Heart className="h-4 w-4" />
            </Button>
            <Button 
              size="icon" 
              variant="secondary" 
              className="rounded-full shadow-lg bg-white/90 hover:bg-white hover:text-primary w-10 h-10"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <Eye className="h-4 w-4" />
            </Button>
          </div>

          {/* Add to cart overlay */}
          <div className="absolute inset-x-0 bottom-0 p-4 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-4 group-hover:translate-y-0 z-10">
            <Button 
              className="w-full shadow-xl rounded-xl h-12 text-base font-semibold bg-primary hover:bg-primary/90" 
              disabled={product.stock === 0}
              onClick={handleAddToCart}
            >
              <ShoppingCart className="h-5 w-5 mr-2" />
              Add to Cart
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Category */}
          <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-2">
            {product.category}
          </p>
          
          {/* Name */}
          <h3 className="font-semibold text-foreground line-clamp-2 mb-3 text-base group-hover:text-primary transition-colors leading-snug">
            {product.name}
          </h3>

          {/* Rating */}
          <div className="flex items-center gap-1.5 mb-4">
            <div className="flex items-center gap-0.5">
              {[...Array(5)].map((_, i) => (
                <Star 
                  key={i} 
                  className={`h-4 w-4 ${i < Math.floor(product.rating) ? 'fill-warning text-warning' : 'fill-muted text-muted'}`} 
                />
              ))}
            </div>
            <span className="text-sm font-medium text-foreground">{product.rating.toFixed(1)}</span>
            <span className="text-sm text-muted-foreground">({product.reviews_count})</span>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold text-primary">
              ₦{product.price.toLocaleString()}
            </span>
            {product.original_price && (
              <span className="text-sm text-muted-foreground line-through">
                ₦{product.original_price.toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>

      <AddToCartDialog
        open={showCartDialog}
        onOpenChange={setShowCartDialog}
        productName={product.name}
        productImage={productImage}
        quantity={1}
        price={product.price}
      />
    </>
  );
}
