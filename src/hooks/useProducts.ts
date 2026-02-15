import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Product, Category, ProductSpecification } from '@/types/database';
import { useToast } from '@/hooks/use-toast';
import { Json } from '@/integrations/supabase/types';

// Helper to safely parse specifications from JSON
function parseSpecifications(specs: Json | null): ProductSpecification[] | null {
  if (!specs || !Array.isArray(specs)) return null;
  return specs.map((s) => ({
    key: typeof s === 'object' && s !== null && 'key' in s ? String(s.key) : '',
    value: typeof s === 'object' && s !== null && 'value' in s ? String(s.value) : '',
  }));
}

// Helper to transform DB row to Product type
function transformProduct(row: any): Product {
  return {
    ...row,
    specifications: parseSpecifications(row.specifications),
  };
}

export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(transformProduct);
    },
  });
}

export function useActiveProducts() {
  return useQuery({
    queryKey: ['products', 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(transformProduct);
    },
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      return data ? transformProduct(data) : null;
    },
    enabled: !!id,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data as Category[];
    },
  });
}

export function useCategoriesWithCount() {
  return useQuery({
    queryKey: ['categories', 'withCount'],
    queryFn: async () => {
      const { data: categories, error: catError } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });

      if (catError) throw catError;

      const { data: products, error: prodError } = await supabase
        .from('products')
        .select('category')
        .eq('status', 'active');

      if (prodError) throw prodError;

      const counts: Record<string, number> = {};
      products?.forEach((p) => {
        counts[p.category] = (counts[p.category] || 0) + 1;
      });

      return (categories as Category[]).map((cat) => ({
        ...cat,
        count: counts[cat.name] || 0,
      }));
    },
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => {
      const initialStock = product.stock;
      const costPrice = product.cost_price;

      // Insert product with stock=0 initially (RPC will add the stock)
      const dbProduct = {
        ...product,
        stock: 0, // Start with 0, RPC will add stock
        specifications: product.specifications as unknown as Json,
      };
      const { data, error } = await supabase
        .from('products')
        .insert(dbProduct)
        .select()
        .single();

      if (error) throw error;

      // Create inventory batch if stock > 0 (this also updates product.stock)
      if (initialStock > 0 && costPrice > 0) {
        const { error: batchError } = await supabase.rpc('add_inventory_batch', {
          p_product_id: data.id,
          p_quantity: initialStock,
          p_cost_price: costPrice,
        });
        if (batchError) {
          console.error('Failed to create inventory batch:', batchError);
        }
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-batches'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-batches-with-products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast({ title: 'Product created successfully' });
    },
    onError: (error) => {
      toast({ title: 'Failed to create product', description: error.message, variant: 'destructive' });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Product> & { id: string }) => {
      const dbUpdates = {
        ...updates,
        specifications: updates.specifications as unknown as Json,
      };
      const { data, error } = await supabase
        .from('products')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast({ title: 'Product updated successfully' });
    },
    onError: (error) => {
      toast({ title: 'Failed to update product', description: error.message, variant: 'destructive' });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast({ title: 'Product deleted successfully' });
    },
    onError: (error) => {
      toast({ title: 'Failed to delete product', description: error.message, variant: 'destructive' });
    },
  });
}
