import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Twitter, Youtube, Mail, MapPin, Phone, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import logo from '@/assets/logo.png';

export const StoreFooter = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>((props, ref) => {
  return (
    <footer ref={ref} className="bg-foreground text-card relative overflow-hidden" {...props}>
      {/* Decorative gradient */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/10 rounded-full blur-[150px]" />
      
      <div className="container mx-auto px-4 py-16 lg:py-20 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand - Takes more space */}
          <div className="lg:col-span-4">
            <Link to="/" className="flex items-center gap-2 mb-6">
              <img src={logo} alt="Fixam" className="h-12 w-auto brightness-0 invert" />
            </Link>
            <p className="text-card/70 mb-6 leading-relaxed">
              Nigeria's trusted destination for premium cookware, kitchen appliances, and culinary tools. 
              Elevating African kitchens since 2020.
            </p>
            
            {/* Contact info */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3 text-card/60">
                <MapPin className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm">Lagos, Nigeria</span>
              </div>
              <div className="flex items-center gap-3 text-card/60">
                <Phone className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm">+234 800 000 0000</span>
              </div>
              <div className="flex items-center gap-3 text-card/60">
                <Mail className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm">hello@fixam.africa</span>
              </div>
            </div>
            
            {/* Social links */}
            <div className="flex gap-2">
              {[
                { icon: Facebook, href: '#' },
                { icon: Instagram, href: '#' },
                { icon: Twitter, href: '#' },
                { icon: Youtube, href: '#' },
              ].map((social, i) => (
                <a 
                  key={i} 
                  href={social.href} 
                  className="w-10 h-10 rounded-xl bg-card/10 hover:bg-primary flex items-center justify-center transition-all duration-300 hover:scale-110"
                >
                  <social.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h4 className="font-bold text-lg mb-6">Shop</h4>
            <ul className="space-y-3">
              {[
                { name: 'All Products', href: '/products' },
                { name: 'New Arrivals', href: '/products?sort=newest' },
                { name: 'Best Sellers', href: '/products?sort=rating' },
                { name: 'Cookware', href: '/products?category=Cookware' },
                { name: 'Appliances', href: '/products?category=Appliances' },
              ].map((link, i) => (
                <li key={i}>
                  <Link 
                    to={link.href} 
                    className="text-card/60 hover:text-primary transition-colors text-sm inline-flex items-center gap-2 group"
                  >
                    <span>{link.name}</span>
                    <ArrowRight className="h-3 w-3 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Service */}
          <div className="lg:col-span-2">
            <h4 className="font-bold text-lg mb-6">Support</h4>
            <ul className="space-y-3">
              {[
                { name: 'Contact Us', href: '/contact' },
                { name: 'Shipping Info', href: '/shipping' },
                { name: 'Returns', href: '/returns' },
                { name: 'FAQ', href: '/faq' },
                { name: 'Track Order', href: '/orders' },
              ].map((link, i) => (
                <li key={i}>
                  <Link 
                    to={link.href} 
                    className="text-card/60 hover:text-primary transition-colors text-sm inline-flex items-center gap-2 group"
                  >
                    <span>{link.name}</span>
                    <ArrowRight className="h-3 w-3 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4">
            <h4 className="font-bold text-lg mb-6">Stay Updated</h4>
            <p className="text-card/60 mb-6 text-sm leading-relaxed">
              Subscribe to our newsletter for exclusive deals, new arrivals, and kitchen tips delivered to your inbox.
            </p>
            <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
              <div className="flex gap-2">
                <Input 
                  type="email"
                  placeholder="Enter your email" 
                  className="bg-card/10 border-card/20 text-card placeholder:text-card/40 rounded-xl h-12 focus:border-primary" 
                />
                <Button size="icon" className="shrink-0 h-12 w-12 rounded-xl">
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-card/40">
                By subscribing, you agree to our Privacy Policy.
              </p>
            </form>
            
            {/* Payment methods placeholder */}
            <div className="mt-8">
              <p className="text-xs text-card/40 mb-3">We accept</p>
              <div className="flex gap-2">
                {['Visa', 'MC', 'Paystack'].map((method, i) => (
                  <div 
                    key={i} 
                    className="px-3 py-1.5 bg-card/10 rounded-lg text-xs font-medium text-card/60"
                  >
                    {method}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-16 pt-8 border-t border-card/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-card/50">
            © {new Date().getFullYear()} Fixam Africa. All rights reserved.
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-sm text-card/50">
            <Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-primary transition-colors">Terms of Service</Link>
            <Link to="/cookies" className="hover:text-primary transition-colors">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
});

StoreFooter.displayName = "StoreFooter";
