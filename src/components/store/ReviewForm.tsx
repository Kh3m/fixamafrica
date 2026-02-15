import { useState } from 'react';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useCreateReview, useUpdateReview } from '@/hooks/useReviews';
import { Review } from '@/types/database';

interface ReviewFormProps {
  productId: string;
  existingReview?: Review | null;
  onCancel?: () => void;
}

export function ReviewForm({ productId, existingReview, onCancel }: ReviewFormProps) {
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState(existingReview?.comment || '');
  
  const createReview = useCreateReview();
  const updateReview = useUpdateReview();
  const isSubmitting = createReview.isPending || updateReview.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) return;

    if (existingReview) {
      await updateReview.mutateAsync({ id: existingReview.id, productId, rating, comment });
    } else {
      await createReview.mutateAsync({ productId, rating, comment });
    }
    
    if (!existingReview) {
      setRating(0);
      setComment('');
    }
    onCancel?.();
  };

  return (
    <form onSubmit={handleSubmit} className="bg-secondary/30 rounded-xl p-6 space-y-4">
      <h3 className="font-semibold text-lg">
        {existingReview ? 'Update Your Review' : 'Write a Review'}
      </h3>
      
      <div>
        <p className="text-sm text-muted-foreground mb-2">Your Rating</p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              className="p-1 transition-transform hover:scale-110"
            >
              <Star
                className={`h-6 w-6 ${
                  star <= (hoverRating || rating)
                    ? 'fill-warning text-warning'
                    : 'text-muted-foreground'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <Textarea
          placeholder="Share your experience with this product..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
        />
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={rating === 0 || isSubmitting}>
          {isSubmitting ? 'Submitting...' : existingReview ? 'Update Review' : 'Submit Review'}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
