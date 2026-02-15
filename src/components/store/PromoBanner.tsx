import { ArrowRight, Clock, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export function PromoBanner() {
  return (
    <section className="py-16 lg:py-20">
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-foreground via-foreground/95 to-foreground/90">
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary/15 rounded-full blur-[80px] translate-y-1/2 -translate-x-1/2" />
          
          {/* Pattern overlay */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
            }} />
          </div>
          
          <div className="relative z-10 px-8 py-14 lg:px-16 lg:py-20 flex flex-col lg:flex-row items-center justify-between gap-10">
            <div className="text-center lg:text-left max-w-2xl">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 bg-primary/20 backdrop-blur-sm px-5 py-2.5 rounded-full mb-6">
                <Zap className="h-4 w-4 text-primary" />
                <span className="text-sm font-bold text-primary uppercase tracking-wider">Flash Sale</span>
                <div className="flex items-center gap-1 text-primary/80 text-sm font-medium ml-2">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Ends in 24hrs</span>
                </div>
              </div>
              
              {/* Heading */}
              <h2 className="text-4xl lg:text-5xl xl:text-6xl font-bold text-card mb-4 leading-tight">
                Up to <span className="text-primary">40% Off</span>
                <br />Cookware & Appliances
              </h2>
              
              {/* Description */}
              <p className="text-card/70 text-lg lg:text-xl leading-relaxed">
                Upgrade your kitchen with professional-grade pots, pans, knives, and premium appliances. 
                Limited stock available!
              </p>
            </div>
            
            {/* CTA */}
            <div className="flex flex-col items-center lg:items-end gap-4">
              <Link to="/products">
                <Button 
                  size="lg" 
                  className="h-16 px-10 text-lg font-bold rounded-full bg-primary hover:bg-primary/90 shadow-glow transition-all duration-300 hover:scale-105 group"
                >
                  Shop the Sale
                  <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <p className="text-card/50 text-sm">*While supplies last. Terms apply.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
