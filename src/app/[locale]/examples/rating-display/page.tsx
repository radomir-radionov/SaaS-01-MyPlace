import { RatingDisplay } from "@/shared/components/ui/rating-display";

/**
 * Demo: `/{locale}/examples/rating-display` (App Router + next-intl).
 *
 * Layout: `4.8 ★★★★☆ (128) Start a discussion!` — numeric, five stars with
 * proportional fill (4.8 ≈ four full + one partial), review count, optional link.
 */
export default function RatingDisplayExamplePage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <div>
        <h1 className="mb-4 text-lg font-semibold text-slate-900">
          RatingDisplay
        </h1>
        <p className="mb-6 text-sm text-slate-600">
          Compact marketplace-style row: number, 5-star strip, (count),
          and optional &quot;Start a discussion!&quot; link.
        </p>
        <ul className="space-y-4 text-slate-700">
          <li className="rounded-lg border border-slate-200 bg-white p-4">
            <RatingDisplay
              rating={5}
              reviewsCount={5}
              discussionUrl="/examples/rating-inline"
            />
            <p className="mt-2 text-xs text-slate-500">
              Matches: 5 + five filled stars + (5) + link
            </p>
          </li>
          <li className="rounded-lg border border-slate-200 bg-white p-4">
            <RatingDisplay
              rating={4.8}
              reviewsCount={128}
              discussionUrl="/"
            />
          </li>
          <li className="rounded-lg border border-slate-200 bg-white p-4">
            <RatingDisplay rating={3.2} reviewsCount={1} />
            <p className="mt-2 text-xs text-slate-500">
              No discussion link when <code className="rounded bg-slate-100 px-1">discussionUrl</code>{" "}
              is omitted
            </p>
          </li>
        </ul>
      </div>
    </main>
  );
}
