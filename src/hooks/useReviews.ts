import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Review } from '@/types/database';
import { useToast } from '@/hooks/use-toast';

export function useProductReviews(productId: string | undefined) {
  return useQuery({
    queryKey: ['reviews', productId],
    queryFn: async () => {
      if (!productId) return [];
      
      // First get reviews
      const { data: reviews, error: reviewsError } = await supabase
        .from('reviews')
        .select('*')
        .eq('product_id', productId)
        .order('created_at', { ascending: false });

      if (reviewsError) throw reviewsError;
      if (!reviews || reviews.length === 0) return [];

      // Then get profiles for all user_ids
      const userIds = [...new Set(reviews.map(r => r.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .in('user_id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

      return reviews.map(r => ({
        ...r,
        profiles: profileMap.get(r.user_id) || { full_name: null },
      })) as Review[];
    },
    enabled: !!productId,
  });
}

export function useUserReview(productId: string | undefined, userId: string | undefined) {
  return useQuery({
    queryKey: ['reviews', productId, userId],
    queryFn: async () => {
      if (!productId || !userId) return null;
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('product_id', productId)
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      return data as Review | null;
    },
    enabled: !!productId && !!userId,
  });
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ productId, rating, comment }: { productId: string; rating: number; comment: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Must be logged in to review');

      const { data, error } = await supabase
        .from('reviews')
        .insert({
          product_id: productId,
          user_id: user.id,
          rating,
          comment: comment || null,
        })
        .select()
        .single();

      if (error) throw error;

      // Update product rating and reviews_count
      const { data: reviews } = await supabase
        .from('reviews')
        .select('rating')
        .eq('product_id', productId);

      if (reviews && reviews.length > 0) {
        const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
        await supabase
          .from('products')
          .update({ rating: Math.round(avgRating * 10) / 10, reviews_count: reviews.length })
          .eq('id', productId);
      }

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews', variables.productId] });
      queryClient.invalidateQueries({ queryKey: ['product', variables.productId] });
      toast({ title: 'Review submitted successfully!' });
    },
    onError: (error) => {
      toast({ title: 'Failed to submit review', description: error.message, variant: 'destructive' });
    },
  });
}

export function useUpdateReview() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, productId, rating, comment }: { id: string; productId: string; rating: number; comment: string }) => {
      const { data, error } = await supabase
        .from('reviews')
        .update({ rating, comment: comment || null })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      // Update product rating
      const { data: reviews } = await supabase
        .from('reviews')
        .select('rating')
        .eq('product_id', productId);

      if (reviews && reviews.length > 0) {
        const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
        await supabase
          .from('products')
          .update({ rating: Math.round(avgRating * 10) / 10 })
          .eq('id', productId);
      }

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews', variables.productId] });
      queryClient.invalidateQueries({ queryKey: ['product', variables.productId] });
      toast({ title: 'Review updated successfully!' });
    },
    onError: (error) => {
      toast({ title: 'Failed to update review', description: error.message, variant: 'destructive' });
    },
  });
}

export function useDeleteReview() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, productId }: { id: string; productId: string }) => {
      const { error } = await supabase
        .from('reviews')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Update product rating
      const { data: reviews } = await supabase
        .from('reviews')
        .select('rating')
        .eq('product_id', productId);

      const avgRating = reviews && reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;
      
      await supabase
        .from('products')
        .update({ rating: Math.round(avgRating * 10) / 10, reviews_count: reviews?.length || 0 })
        .eq('id', productId);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews', variables.productId] });
      queryClient.invalidateQueries({ queryKey: ['product', variables.productId] });
      toast({ title: 'Review deleted' });
    },
    onError: (error) => {
      toast({ title: 'Failed to delete review', description: error.message, variant: 'destructive' });
    },
  });
}
