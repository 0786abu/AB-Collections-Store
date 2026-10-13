"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-[24px] border border-[#eee0c7] bg-[#fffbf3] p-8">
      <h2 className="text-[24px]! font-semibold!">
        Something needs another look.
      </h2>
      <p className="mt-3 text-[12px] text-[#978971]">
        Please reload this admin page and try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 rounded-xl bg-[#b38b4d] px-5 py-3 text-[12px] text-white shadow-sm"
      >
        Try again
      </button>
    </div>
  );
}
