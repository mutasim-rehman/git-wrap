"use client";

import { useState } from "react";
import type { Insight, InsightEvidence, StoryEvidence } from "@/lib/intelligence/types";

function isInsight(evidence: InsightEvidence | Insight | StoryEvidence): evidence is Insight {
  return "evidence" in evidence && typeof (evidence as Insight).discovery === "string";
}

function isStory(evidence: InsightEvidence | Insight | StoryEvidence): evidence is StoryEvidence {
  return "summary" in evidence && "before" in evidence;
}

export function Evidence({
  evidence,
}: {
  evidence: InsightEvidence | Insight | StoryEvidence | null | undefined;
}) {
  const [open, setOpen] = useState(false);
  if (!evidence) return null;

  let observation = "";
  let interpretation = "";
  let method = "";
  let sampleSize = 0;
  let dataCoverage = 0;
  let confidence = "";
  const extras: string[] = [];

  if (isInsight(evidence)) {
    observation = evidence.evidence.summary || evidence.observation;
    interpretation = evidence.whyItMatters || evidence.interpretation;
    method = evidence.evidence.method || evidence.method;
    sampleSize = evidence.evidence.sampleSize || evidence.sampleSize;
    dataCoverage = evidence.evidence.dataCoverage || evidence.dataCoverage;
    confidence = evidence.confidence;
    const story = evidence.evidence;
    if (story.before != null && story.after != null) {
      extras.push(`Before ${story.before} → after ${story.after}`);
    }
    if (story.pValue != null) extras.push(`p ${story.pValue.toFixed(4)}`);
    if (story.effectSize != null) {
      extras.push(
        `${story.effectLabel ?? "effect"} ${story.effectSize > 0 && !String(story.effectSize).includes(".") ? "+" : ""}${story.effectSize}`,
      );
    }
  } else if (isStory(evidence)) {
    observation = evidence.summary;
    interpretation = "";
    method = evidence.method;
    sampleSize = evidence.sampleSize;
    dataCoverage = evidence.dataCoverage;
    confidence = "";
    if (evidence.before != null && evidence.after != null) {
      extras.push(`Before ${evidence.before} → after ${evidence.after}`);
    }
    if (evidence.pValue != null) extras.push(`p ${evidence.pValue.toFixed(4)}`);
    if (evidence.effectSize != null) {
      extras.push(`${evidence.effectLabel ?? "effect"} ${evidence.effectSize}`);
    }
  } else {
    observation = evidence.observation;
    interpretation = evidence.interpretation;
    method = evidence.method;
    sampleSize = evidence.sampleSize;
    dataCoverage = evidence.dataCoverage;
    confidence = evidence.confidence;
  }

  return (
    <div className="relative z-30 mt-3 w-full max-w-xl">
      <button
        type="button"
        aria-expanded={open}
        className="font-mono text-xs uppercase tracking-[0.16em] underline decoration-current/40 underline-offset-4 sm:text-sm"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
      >
        {open ? "Hide calculation" : "How this was calculated"}
      </button>
      {open ? (
        <div className="mt-2 max-h-[40vh] overflow-y-auto border border-current/20 bg-ink/40 p-3 font-mono text-xs leading-5 opacity-95 backdrop-blur-sm sm:text-[13px] sm:leading-6">
          {observation ? <p>{observation}</p> : null}
          {interpretation ? <p className="mt-2">{interpretation}</p> : null}
          {method ? <p className="mt-2 opacity-80">{method}</p> : null}
          {extras.length ? <p className="mt-2">{extras.join(" · ")}</p> : null}
          <p className="mt-2">
            Sample {sampleSize} · coverage {Math.round(dataCoverage * 100)}%
            {confidence ? ` · ${confidence} confidence` : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}
