'use client';
import { useEffect, useState } from 'react';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { GetAdminProductReviews } from '@/redux/admin/actions/reviewActions';
import { emptyReviews } from '@/redux/slices/reviewSlice';
import { ReviewCards, ReviewSkeleton, ReviewPagination } from '@/components/product/ReviewCards';
import Panel, { panelTitle } from '../../ui/Panel';
import Button from '../../ui/Button';
export default function ProductDetailReviews({ productId }: { productId: string }) {
  const dispatch = useAdminDispatch();
  const state = useAdminSelector((s) => s.reviews[productId] || emptyReviews);
  const [page, setPage] = useState(1);
  useEffect(() => {
    void dispatch(GetAdminProductReviews(productId, page));
  }, [dispatch, productId, page]);
  return (
    <Panel className="mt-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className={panelTitle}>Customer reviews</h2>
          <p className="mt-1 text-xs text-[#92836c]">Verified feedback for this product.</p>
        </div>
        <span className="text-xs text-[#a57932]">
          {state.total} reviews{state.total > 0 ? ` · ${state.average.toFixed(1)} / 5` : ''}
        </span>
      </div>
      {state.error && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {state.error}{' '}
          <Button small onClick={() => dispatch(GetAdminProductReviews(productId, page))}>
            Try again
          </Button>
        </p>
      )}
      {state.loading || (!state.loaded && !state.error) ? (
        <ReviewSkeleton />
      ) : state.reviews.length ? (
        <ReviewCards reviews={state.reviews} />
      ) : (
        !state.error && (
          <p className="py-8 text-center text-sm text-[#92836c]">
            No reviews for this product yet.
          </p>
        )
      )}
      <ReviewPagination
        page={state.page}
        pages={state.pages}
        total={state.total}
        disabled={state.loading}
        onChange={setPage}
      />
    </Panel>
  );
}
