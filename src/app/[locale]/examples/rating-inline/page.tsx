"use client";

import { useState } from "react";
import { RatingInlineSummary } from "@/shared/components/ui/rating-inline-summary";

/**
 * Demo route: /[locale]/examples/rating-inline
 * Remove or protect in production if you do not want a public demo.
 */
export default function RatingInlineExamplePage() {
  const [picked, setPicked] = useState(3);

  return (
    <main className="mx-auto max-w-2xl space-y-10 p-8">
      <div>
        <h1 className="mb-2 text-lg font-semibold text-slate-900">
          Read-only (half-star display)
        </h1>
        <RatingInlineSummary
          rating={4.5}
          reviewsCount={128}
          discussionHref="/"
          discussionLabel="Начните обсуждение!"
        />
      </div>

      <div>
        <h1 className="mb-2 text-lg font-semibold text-slate-900">
          Interactive (hover + onRate)
        </h1>
        <RatingInlineSummary
          rating={picked}
          reviewsCount={42}
          onRate={(n) => setPicked(n)}
          discussionHref="/"
          discussionLabel="Start discussion"
        />
        <p className="mt-2 text-xs text-slate-500">
          Last picked: {picked} (full stars only when submitting via stars)
        </p>
      </div>
    </main>
  );
}
