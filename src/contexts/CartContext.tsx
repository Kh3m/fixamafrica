import { createContext, useContext, useState, ReactNode } from 'react';
import { toast } from '@/hooks/use-toast';

// Simplified product info for cart - we only need essential fields
export interface CartProduct {
  id: string;
  name: string;
  price: number;
  images: string[];
  category: string;
  stock: number;
}

export interface CartItem {
  product: CartProduct;
  quantity: number;
  variation?: string;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: CartProduct, quantity?: number, variation?: string) => boolean;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => boolean;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  getItemQuantity: (productId: string, variation?: string) => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const getItemQuantity = (productId: string, variation?: string): number => {
    const item = items.find(
      (item) => item.product.id === productId && item.variation === variation
    );
    return item?.quantity || 0;
  };

  const addToCart = (product: CartProduct, quantity = 1, variation?: string): boolean => {
    const currentQty = getItemQuantity(product.id, variation);
    const newQty = currentQty + quantity;

    // Check if adding would exceed stock
    if (newQty > product.stock) {
      const available = product.stock - currentQty;
      if (available <= 0) {
        toast({
          title: 'Stock limit reached',
          description: `You already have the maximum available quantity of ${product.name} in your cart.`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Limited stock',
          description: `Only ${available} more ${product.name} available. You have ${currentQty} in cart.`,
          variant: 'destructive',
        });
      }
      return false;
    }

    setItems((prev) => {
      const existingItem = prev.find(
        (item) => item.product.id === product.id && item.variation === variation
      );

      if (existingItem) {
        return prev.map((item) =>
          item.product.id === product.id && item.variation === variation
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      return [...prev, { product, quantity, variation }];
    });
    return true;
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number): boolean => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return true;
    }

    const item = items.find((item) => item.product.id === productId);
    if (!item) return false;

    // Check if new quantity exceeds stock
    if (quantity > item.product.stock) {
      toast({
        title: 'Stock limit reached',
        description: `Only ${item.product.stock} ${item.product.name} available.`,
        variant: 'destructive',
      });
      return false;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
    return true;
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalPrice = items.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
