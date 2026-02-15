import { StoreHeader } from '@/components/layout/StoreHeader';
import { HeroSection } from '@/components/store/HeroSection';
import { CategoryGrid } from '@/components/store/CategoryGrid';
import { FeaturedProducts } from '@/components/store/FeaturedProducts';
import { PromoBanner } from '@/components/store/PromoBanner';
import { TrustBadges } from '@/components/store/TrustBadges';
import { StoreFooter } from '@/components/store/StoreFooter';

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <StoreHeader />
      <main>
        <HeroSection />
        <CategoryGrid />
        <FeaturedProducts />
        <PromoBanner />
        <TrustBadges />
      </main>
      <StoreFooter />
    </div>
  );
};

export default Index;
