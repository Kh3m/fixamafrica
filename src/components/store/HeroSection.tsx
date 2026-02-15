import { ArrowRight, Truck, Shield, Headphones, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import heroImage from '@/assets/hero-kitchen.png';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden min-h-[90vh] flex items-center">
      {/* Background Image with Ken Burns effect */}
      <div 
        className="absolute inset-0 bg-cover bg-center scale-105 animate-[pulse_20s_ease-in-out_infinite]"
        style={{ 
          backgroundImage: `url(${heroImage})`,
          animationName: 'kenBurns'
        }}
      />
      
      {/* Layered gradient overlays for depth */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/50 to-black/80" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-black/40" />
      
      {/* Animated gradient orb */}
      <div className="absolute top-1/4 -right-32 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-pulse-soft" />
      <div className="absolute bottom-1/4 -left-32 w-80 h-80 bg-primary/15 rounded-full blur-[100px] animate-pulse-soft" style={{ animationDelay: '1.5s' }} />

      <div className="container mx-auto px-4 relative z-10">
        <div className="py-16 lg:py-24">
          <div className="max-w-4xl mx-auto text-center">
            {/* Floating badge */}
            <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 backdrop-blur-md rounded-full text-sm font-medium text-white mb-8 animate-fade-in border border-white/10 shadow-lg">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Premium Kitchen Products</span>
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            </div>
            
            {/* Main heading with gradient */}
            <h1 className="text-5xl sm:text-6xl lg:text-8xl font-extrabold text-white mb-6 leading-[1.1] tracking-tight animate-slide-up">
              <span className="block">Elevate Your</span>
              <span className="block bg-gradient-to-r from-primary via-orange-400 to-primary bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]">
                Kitchen Experience
              </span>
            </h1>
            
            {/* Subheading */}
            <p className="text-lg sm:text-xl lg:text-2xl text-white/80 mb-10 max-w-2xl mx-auto leading-relaxed animate-slide-up font-light" style={{ animationDelay: '0.15s' }}>
              Discover Africa's finest collection of premium cookware, 
              smart appliances, and culinary essentials.
            </p>
            
            {/* CTA buttons */}
            <div className="flex flex-wrap justify-center gap-4 animate-slide-up" style={{ animationDelay: '0.25s' }}>
              <Link to="/products">
                <Button 
                  size="lg" 
                  className="h-14 px-8 text-base font-semibold rounded-full bg-primary hover:bg-primary/90 shadow-glow transition-all duration-300 hover:scale-105 group"
                >
                  Shop Collection
                  <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link to="/products?category=Appliances">
                <Button 
                  size="lg" 
                  variant="outline"
                  className="h-14 px-8 text-base font-semibold rounded-full border-2 border-white/30 text-white hover:bg-white/10 hover:border-white/50 transition-all duration-300"
                >
                  Explore Appliances
                </Button>
              </Link>
            </div>
            
            {/* Stats */}
            <div className="flex flex-wrap justify-center gap-8 mt-14 animate-fade-in" style={{ animationDelay: '0.4s' }}>
              {[
                { value: '10K+', label: 'Happy Customers' },
                { value: '500+', label: 'Products' },
                { value: '4.9', label: 'Average Rating' },
              ].map((stat, i) => (
                <div key={i} className="text-center">
                  <p className="text-3xl lg:text-4xl font-bold text-white">{stat.value}</p>
                  <p className="text-sm text-white/60 mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Features bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-8 lg:pb-12">
          {[
            { icon: Truck, title: 'Free Delivery', desc: 'Orders over ₦50,000' },
            { icon: Shield, title: 'Secure Payment', desc: '100% protected checkout' },
            { icon: Headphones, title: '24/7 Support', desc: 'Dedicated customer care' },
          ].map((feature, i) => (
            <div
              key={i}
              className="group flex items-center gap-4 bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300 animate-fade-in cursor-default"
              style={{ animationDelay: `${0.5 + i * 0.1}s` }}
            >
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-white text-lg">{feature.title}</p>
                <p className="text-sm text-white/60">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Bottom fade for smooth transition */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
      
      {/* Custom keyframes for Ken Burns effect */}
      <style>{`
        @keyframes kenBurns {
          0%, 100% { transform: scale(1.05) translateX(0); }
          50% { transform: scale(1.1) translateX(-1%); }
        }
      `}</style>
    </section>
  );
}
