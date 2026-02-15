import { ArrowRight, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ProductCard } from './ProductCard';
import { Skeleton } from '@/components/ui/skeleton';
import { useActiveProducts } from '@/hooks/useProducts';

export function FeaturedProducts() {
  const { data: products = [], isLoading } = useActiveProducts();
  const featuredProducts = products.slice(0, 8);

  return (
    <section className="py-16 lg:py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-secondary/40 via-secondary/20 to-background" />
      
      <div className="container mx-auto px-4 relative z-10">
        {/* Section header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 mb-12 lg:mb-16">
          <div>
            <div className="inline-flex items-center gap-2 text-primary font-semibold text-sm uppercase tracking-wider mb-3">
              <Flame className="h-4 w-4" />
              <span>Hot Picks</span>
            </div>
            <h2 className="text-3xl lg:text-5xl font-bold text-foreground mb-3">
              Featured Products
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl">
              Handpicked favorites loved by thousands of home chefs across Africa
            </p>
          </div>
          <Link to="/products">
            <Button 
              variant="outline" 
              size="lg"
              className="gap-2 rounded-full border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300 group"
            >
              View All Products
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-card rounded-2xl overflow-hidden">
                <Skeleton className="aspect-square" />
                <div className="p-5">
                  <Skeleton className="h-3 w-16 mb-3" />
                  <Skeleton className="h-5 w-full mb-2" />
                  <Skeleton className="h-5 w-3/4 mb-4" />
                  <Skeleton className="h-4 w-24 mb-4" />
                  <Skeleton className="h-6 w-28" />
                </div>
              </div>
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {featuredProducts.map((product, i) => (
              <div
                key={product.id}
                className="animate-fade-in"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-card rounded-3xl">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-secondary/50 flex items-center justify-center">
              <Flame className="h-10 w-10 text-muted-foreground" />
            </div>
            <p className="text-xl text-muted-foreground">No products available yet.</p>
            <p className="text-muted-foreground mt-2">Check back soon for amazing products!</p>
          </div>
        )}
      </div>
    </section>
  );
}
