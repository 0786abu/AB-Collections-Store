'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LuStar, LuPencil } from 'react-icons/lu';
import type { Product } from '@/types';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AddProductReview, GetProductReviews } from '@/redux/actions/reviewActions';
import { emptyReviews } from '@/redux/slices/reviewSlice';
import Overlay from '../ui/Overlay';
import Button from '../ui/Button';
import { ReviewStars, ReviewCards, ReviewSkeleton, ReviewPagination } from './ReviewCards';
import styles from './ReviewsSection.module.css';

export default function ReviewsSection({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.reviews[product.id] || emptyReviews);
  const authenticated = useAppSelector((s) => s.auth.authenticated);
  const section = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    if (section.current) observer.observe(section.current);
    return () => observer.disconnect();
  }, [product.id]);
  useEffect(() => {
    if (visible) void dispatch(GetProductReviews(product.id, page));
  }, [dispatch, product.id, page, visible]);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const values = {
      productId: product.id,
      rating,
      title: String(fields.get('title') || ''),
      message: String(fields.get('message') || ''),
    };
    if (await dispatch(AddProductReview(values))) {
      setOpen(false);
      form.reset();
      setRating(5);
      setPage(1);
    }
  }
  function handlePage(next: number) {
    if (!state.loading && !state.submitting) setPage(next);
  }
  return (
    <section
      id="reviews"
      ref={section}
      className={styles.section}
      aria-labelledby="product-reviews-title"
    >
      <div className={styles.header}>
        <div>
          <h2 id="product-reviews-title">Customer reviews</h2>
          <p>Experiences from verified customers.</p>
        </div>
        {authenticated ? (
          <Button
            onClick={() => setOpen(true)}
            disabled={!state.loaded || state.loading || state.submitting}
          >
            <LuPencil size={14} /> Write a review
          </Button>
        ) : (
          <Button href="/login">Sign in to write a review</Button>
        )}
      </div>
      <div className={styles.layout}>
        <aside className={styles.summary}>
          <strong>{state.total ? state.average.toFixed(1) : '—'}</strong>
          <ReviewStars rating={state.average} />
          <p>{state.total} reviews</p>
          {[5, 4, 3, 2, 1].map((star) => (
            <div key={star} className={styles.bar}>
              <span>{star} ★</span>
              <progress
                aria-label={`${star} star reviews`}
                max={state.total || 1}
                value={state.stars[star - 1]}
              />
              <span>{state.stars[star - 1]}</span>
            </div>
          ))}
        </aside>
        <div>
          {state.error && (
            <div role="alert" className={styles.error}>
              {state.error}{' '}
              <Button size="small" onClick={() => dispatch(GetProductReviews(product.id, page))}>
                Try again
              </Button>
            </div>
          )}
          {!visible || state.loading || (!state.loaded && !state.error) ? (
            <ReviewSkeleton />
          ) : state.reviews.length ? (
            <ReviewCards reviews={state.reviews} />
          ) : (
            !state.error && (
              <div className={styles.empty}>Be the first to share a review of your purchase.</div>
            )
          )}
          <ReviewPagination
            page={state.page}
            pages={state.pages}
            total={state.total}
            disabled={state.loading || state.submitting}
            onChange={handlePage}
          />
        </div>
      </div>
      <Overlay
        open={open}
        onClose={() => {
          if (!state.submitting) setOpen(false);
        }}
        title="A few words about your experience"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="muted text-xs">
            {product.name}. Reviews are available to customers with a confirmed order for this
            product.
          </p>
          <fieldset>
            <legend className="field-label">Your rating</legend>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setRating(n)}
                  aria-label={`${n} stars`}
                  aria-pressed={n === rating}
                  className="gold-text p-1"
                >
                  <LuStar size={27} fill={n <= rating ? 'currentColor' : 'none'} />
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="field-label" htmlFor="review-title">
              Review title
            </label>
            <input id="review-title" name="title" className="field" required maxLength={80} />
          </div>
          <div>
            <label className="field-label" htmlFor="review-message">
              Your review
            </label>
            <textarea
              id="review-message"
              name="message"
              className="field"
              required
              minLength={10}
              maxLength={1000}
            />
          </div>
          {state.submitError && (
            <p role="alert" className={styles.error}>
              {state.submitError}
            </p>
          )}
          <Button type="submit" variant="gold" className="w-full" disabled={state.submitting}>
            {state.submitting ? 'Saving…' : 'Share your review'}
          </Button>
        </form>
      </Overlay>
    </section>
  );
}
