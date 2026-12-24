import { LuChevronLeft, LuChevronRight, LuStar } from 'react-icons/lu';
import type { ProductReview } from '@/redux/slices/reviewSlice';
import styles from './ReviewsSection.module.css';
export function ReviewStars({ rating }: { rating: number }) {
  return (
    <span className={styles.stars} role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <LuStar key={star} size={14} fill={star <= Math.round(rating) ? 'currentColor' : 'none'} />
      ))}
    </span>
  );
}
export function ReviewSkeleton() {
  return (
    <div className={styles.grid} role="status" aria-label="Loading reviews">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className={styles.skeleton}>
          <div />
          <div />
          <div />
        </div>
      ))}
    </div>
  );
}
export function ReviewCards({ reviews }: { reviews: ProductReview[] }) {
  return (
    <div className={styles.grid}>
      {reviews.map((review) => (
        <article key={review.id} className={styles.card}>
          <div className={styles.person}>
            <span className={styles.avatar}>{review.name.slice(0, 1).toUpperCase()}</span>
            <div>
              <b>{review.name}</b>
              <time dateTime={review.date}>
                {new Date(review.date).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </time>
            </div>
          </div>
          <div className={styles.rating}>
            <ReviewStars rating={review.rating} />
            <span>Verified purchase</span>
          </div>
          <h4>{review.title}</h4>
          <p>{review.message}</p>
        </article>
      ))}
    </div>
  );
}
export function ReviewPagination({
  page,
  pages,
  total,
  disabled,
  onChange,
}: {
  page: number;
  pages: number;
  total: number;
  disabled: boolean;
  onChange: (page: number) => void;
}) {
  if (!total) return null;
  return (
    <nav className={styles.pagination} aria-label="Review pages">
      <span>
        Showing {(page - 1) * 6 + 1}–{Math.min(page * 6, total)} of {total}
      </span>
      <div>
        <button
          type="button"
          aria-label="Previous reviews"
          disabled={disabled || page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <LuChevronLeft />
        </button>
        <span>
          {page} / {pages}
        </span>
        <button
          type="button"
          aria-label="Next reviews"
          disabled={disabled || page >= pages}
          onClick={() => onChange(page + 1)}
        >
          <LuChevronRight />
        </button>
      </div>
    </nav>
  );
}
