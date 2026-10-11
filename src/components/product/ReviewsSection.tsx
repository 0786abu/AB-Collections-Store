'use client';
import { useState } from 'react';
import { LuStar, LuPencil } from 'react-icons/lu';
import type { Product, Review } from '@/types';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { SubmitReview } from '@/redux/actions/accountActions';
import Overlay from '../ui/Overlay';
import Button from '../ui/Button';
const demo = [
  {
    name: 'A',
    rating: 5,
    title: 'A neat everyday charging setup.',
    message: 'Simple, compact and easy to fit into my daily setup.',
  },
  {
    name: 'S',
    rating: 5,
    title: 'Compact and easy to keep on my desk.',
    message: 'The clear product information helped me choose.',
  },
  {
    name: 'R',
    rating: 4,
    title: 'The product details made choosing easier.',
    message: 'Useful images and details for comparing accessories.',
  },
];
function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5 gold-text" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <LuStar
          key={i}
          size={13}
          fill={i < rating ? 'currentColor' : '#e5e2dc'}
          strokeWidth={i < rating ? 1 : 0}
        />
      ))}
    </div>
  );
}
export default function ReviewsSection({ product: p }: { product: Product }) {
  const dispatch = useAppDispatch();
  const saved = useAppSelector((s) => s.account.reviews.filter((r) => r.productId === p.id));
  const user = useAppSelector((s) => s.auth.user);
  const loading = useAppSelector((s) => s.account.loading);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [name, setName] = useState(user?.displayName ?? '');
  const rows: Review[] = [
    ...saved,
    ...(p.id === 'p001'
      ? demo.map((r, i) => ({
          ...r,
          id: `sample-${i}`,
          productId: p.id,
          date: '2026-10-01',
          sample: true,
        }))
      : []),
  ];
  const average = rows.length
    ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1)
    : '—';
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (
      await dispatch(
        SubmitReview({
          productId: p.id,
          name,
          rating,
          title: String(fd.get('title')),
          message: String(fd.get('message')),
        }),
      )
    )
      setOpen(false);
  }
  return (
    <section id="reviews" className="mt-8">
      <div className="section-header">
        <div>
          <h3>Customer reviews</h3>
          <p className="muted text-[11px] mt-1">
            {p.id === 'p001'
              ? 'Includes 3 clearly labelled sample reviews.'
              : 'Share a little about your experience.'}
          </p>
        </div>
        <Button variant="gold" size="small" onClick={() => setOpen(true)}>
          <LuPencil size={14} />
          Write a review
        </Button>
      </div>
      <div className="grid lg:grid-cols-[1.15fr_2.85fr] gap-4">
        <div className="soft-panel p-5 flex gap-5 items-center">
          <div>
            <span className="text-[43px] font-extrabold gold-text tracking-tighter">
              {average}
              <small className="text-xs muted"> / 5</small>
            </span>
            <Stars rating={Math.round(Number(average) || 0)} />
            <p className="text-[10px] muted mt-2">{rows.length} reviews</p>
          </div>
          <div className="flex-1 space-y-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = rows.filter((r) => r.rating === star).length;
              return (
                <div key={star} className="flex gap-2 items-center text-[10px]">
                  <span>{star} ★</span>
                  <div className="h-2 flex-1 bg-stone-200 rounded-full">
                    <div
                      className="bg-gradient-to-r from-[#d1a461] to-[#a17332] h-full rounded-full"
                      style={{ width: `${rows.length ? (count / rows.length) * 100 : 0}%` }}
                    />
                  </div>
                  <span>{count}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {rows.length ? (
            rows.slice(0, 3).map((r) => (
              <article key={r.id} className="soft-panel p-4">
                <div className="flex gap-3 items-center mb-3">
                  <span className="icon-button small text-xs font-bold">{r.name[0]}</span>
                  <div>
                    <p className="text-[9px] muted">{r.sample ? 'Sample review' : r.name}</p>
                    <Stars rating={r.rating} />
                  </div>
                </div>
                <h4 className="text-xs font-bold leading-relaxed">{r.title}</h4>
                <p className="muted text-[11px] mt-2">{r.message}</p>
              </article>
            ))
          ) : (
            <div className="soft-panel p-6 sm:col-span-3 flex flex-col justify-center">
              <h4 className="font-bold">Be the first to share a review.</h4>
              <p className="text-xs muted mt-2">
                Your experience can help someone choose their next essential.
              </p>
            </div>
          )}
        </div>
      </div>
      <Overlay open={open} onClose={() => setOpen(false)} title="A few words about your experience">
        <form onSubmit={submit} className="space-y-4">
          <p className="muted text-xs">{p.name}</p>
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
            <label className="field-label" htmlFor="review-name">
              Your name
            </label>
            <input
              id="review-name"
              className="field"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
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
          <Button type="submit" variant="gold" className="w-full" disabled={loading}>
            {loading ? 'Saving…' : 'Share your review'}
          </Button>
          <p className="text-[10px] muted">Your review is saved on this device.</p>
        </form>
      </Overlay>
    </section>
  );
}
