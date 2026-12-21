"use client";

import { useState } from "react";
import type { InsightEvidence } from "@/lib/intelligence/types";

export function Evidence({ evidence }: { evidence: InsightEvidence | null | undefined }) {
  const [open, setOpen] = useState(false);
  if (!evidence) return null;
  return (
    <div className="relative z-20 mt-3 w-fit">
      <button
        type="button"
        aria-expanded={open}
        className="font-mono text-xs uppercase tracking-[0.16em] underline decoration-current/40 underline-offset-4"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
      >
        {open ? "Hide calculation" : "How this was calculated"}
      </button>
      {open ? (
        <div className="mt-2 border border-current/20 p-3 font-mono text-xs leading-5 opacity-90">
          <p>{evidence.observation}</p>
          <p className="mt-2">{evidence.interpretation}</p>
          <p className="mt-2 opacity-80">{evidence.method}</p>
          <p className="mt-2">
            Sample {evidence.sampleSize} · coverage {Math.round(evidence.dataCoverage * 100)}% ·{" "}
            {evidence.confidence} confidence
          </p>
        </div>
      ) : null}
    </div>
  );
}
