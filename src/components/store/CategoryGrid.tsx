import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { useCategoriesWithCount } from '@/hooks/useProducts';
import { ArrowRight } from 'lucide-react';

export function CategoryGrid() {
  const { data: categories = [], isLoading } = useCategoriesWithCount();

  return (
    <section className="py-16 lg:py-24 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 gradient-warm opacity-50" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-[120px]" />
      
      <div className="container mx-auto px-4 relative z-10">
        {/* Section header */}
        <div className="text-center mb-12 lg:mb-16">
          <span className="inline-block text-primary font-semibold text-sm uppercase tracking-wider mb-3">
            Browse Categories
          </span>
          <h2 className="text-3xl lg:text-5xl font-bold text-foreground mb-4">
            Shop by Category
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Explore our curated collections and find the perfect additions to your kitchen
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-card rounded-2xl p-6 text-center">
                <Skeleton className="w-16 h-16 mx-auto mb-4 rounded-2xl" />
                <Skeleton className="h-5 w-24 mx-auto mb-2" />
                <Skeleton className="h-4 w-16 mx-auto" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-6">
            {categories.map((category, i) => (
              <Link
                key={category.id}
                to={`/products?category=${encodeURIComponent(category.name)}`}
                className="group relative bg-card rounded-2xl p-6 lg:p-8 text-center shadow-card hover:shadow-card-hover transition-all duration-500 hover:-translate-y-2 animate-fade-in overflow-hidden"
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                {/* Hover gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                {/* Icon with animated background */}
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/10 rounded-2xl scale-0 group-hover:scale-100 transition-transform duration-500" />
                  <div className="relative text-5xl lg:text-6xl mb-4 transform group-hover:scale-110 transition-transform duration-300">
                    {category.icon}
                  </div>
                </div>
                
                {/* Category name */}
                <h3 className="font-bold text-foreground group-hover:text-primary transition-colors text-base lg:text-lg relative">
                  {category.name}
                </h3>
                
                {/* Item count */}
                <p className="text-sm text-muted-foreground mt-2 relative">
                  {category.count} {category.count === 1 ? 'item' : 'items'}
                </p>
                
                {/* Arrow indicator */}
                <div className="mt-4 flex justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <ArrowRight className="h-4 w-4 text-primary" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
