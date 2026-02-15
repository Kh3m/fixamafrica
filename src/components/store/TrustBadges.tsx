import { Shield, Truck, RotateCcw, CreditCard, Award, Headphones } from 'lucide-react';

const trustFeatures = [
  {
    icon: Truck,
    title: 'Free Shipping',
    description: 'On orders over ₦50,000',
  },
  {
    icon: RotateCcw,
    title: '30-Day Returns',
    description: 'Easy hassle-free returns',
  },
  {
    icon: Shield,
    title: 'Secure Checkout',
    description: '100% payment protection',
  },
  {
    icon: CreditCard,
    title: 'Flexible Payment',
    description: 'Multiple payment options',
  },
  {
    icon: Award,
    title: 'Quality Guarantee',
    description: 'Premium tested products',
  },
  {
    icon: Headphones,
    title: '24/7 Support',
    description: 'Dedicated customer care',
  },
];

export function TrustBadges() {
  return (
    <section className="py-12 lg:py-16 border-t border-border/50">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 lg:gap-4">
          {trustFeatures.map((feature, i) => (
            <div
              key={i}
              className="flex flex-col items-center text-center group animate-fade-in"
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary group-hover:scale-110 transition-all duration-300">
                <feature.icon className="h-6 w-6 text-primary group-hover:text-primary-foreground transition-colors" />
              </div>
              <h3 className="font-semibold text-foreground text-sm lg:text-base mb-1">
                {feature.title}
              </h3>
              <p className="text-xs lg:text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
