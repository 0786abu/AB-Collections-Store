import Link from "next/link";
export default function NotFound() {
  return (
    <div className="rounded-[24px] border border-[#eee0c7] bg-[#fffbf3] p-8">
      <h2 className="text-[24px]! font-semibold!">This page is unavailable.</h2>
      <p className="mt-3 text-[12px] text-[#978971]">
        Return to the overview to continue.
      </p>
      <Link
        href="/admin"
        className="mt-5 inline-block rounded-xl bg-[#b38b4d] px-5 py-3 text-[12px] text-white"
      >
        Back to overview
      </Link>
    </div>
  );
}
