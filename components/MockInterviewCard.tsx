"use client";

import { useState } from "react";

export function MockInterviewCard() {
  const [noted, setNoted] = useState(false);

  return (
    <section className="rounded-lg border border-dashed border-neutral-300 bg-white p-6">
      <h2 className="text-lg font-semibold">Mock Interview — coming soon</h2>
      <button
        type="button"
        disabled={noted}
        onClick={() => setNoted(true)}
        className="mt-3 rounded-md border border-neutral-300 px-4 py-2 text-sm font-semibold"
      >
        {noted ? "Thanks, noted" : "Notify me"}
      </button>
    </section>
  );
}
