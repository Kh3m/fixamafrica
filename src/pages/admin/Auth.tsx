import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, Shield, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import logo from '@/assets/logo.png';

export default function AdminAuth() {
  const navigate = useNavigate();
  const { signIn, user, isAdmin, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && user && isAdmin) {
      navigate('/admin');
    }
  }, [user, isAdmin, isLoading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const { error } = await signIn(email, password);

    if (error) {
      toast({
        title: 'Authentication failed',
        description: 'Invalid credentials or insufficient permissions.',
        variant: 'destructive',
      });
      setIsSubmitting(false);
      return;
    }

    // Wait for auth state to update and check admin status
    setTimeout(async () => {
      // The auth context will update isAdmin, we need to wait for it
      setIsSubmitting(false);
    }, 1500);
  };

  // Check if logged in user is admin after auth state updates
  useEffect(() => {
    if (user && !isLoading) {
      if (isAdmin) {
        toast({ title: 'Welcome, Admin!' });
        navigate('/admin');
      } else if (!isSubmitting) {
        // User is logged in but not admin
        toast({
          title: 'Access denied',
          description: 'You do not have administrator privileges.',
          variant: 'destructive',
        });
      }
    }
  }, [user, isAdmin, isLoading, navigate, isSubmitting]);

  return (
    <div className="min-h-screen bg-sidebar flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Fixam" className="h-12 w-auto brightness-0 invert" />
            <div className="text-left">
              <span className="block text-2xl font-bold text-white">Fixam</span>
              <span className="text-sm text-sidebar-foreground/60">Admin Portal</span>
            </div>
          </div>
        </div>

        <Card className="bg-sidebar-accent border-sidebar-border">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-xl text-white">Administrator Access</CardTitle>
            <CardDescription className="text-sidebar-foreground/60">
              Sign in with your admin credentials
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sidebar-foreground/80">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sidebar-foreground/50" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 bg-sidebar border-sidebar-border text-white placeholder:text-sidebar-foreground/40"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sidebar-foreground/80">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sidebar-foreground/50" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 bg-sidebar border-sidebar-border text-white placeholder:text-sidebar-foreground/40"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/50 hover:text-sidebar-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full mt-6" 
                size="lg" 
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Authenticating...' : 'Access Dashboard'}
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-sidebar-foreground/40 mt-6">
          This portal is for authorized personnel only.
        </p>
      </div>
    </div>
  );
}
