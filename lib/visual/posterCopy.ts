import type { WrapData } from "@/lib/types";

/**
 * Crisp 1–2 sentence poster body. Never mid-sentence ellipsis truncation.
 * Prefers absolute before/after means when the top insight has them.
 */
export function posterTakeaway(data: WrapData): string {
  const insight = data.intelligence.surprising;
  if (!insight) {
    return data.archetype.rationale || "Verified GitHub activity, nothing invented.";
  }

  const evidence = insight.evidence;
  if (evidence.before != null && evidence.after != null) {
    const dateMatch = insight.discovery.match(/starting ([A-Za-z]+ \d+)/i);
    const when = dateMatch?.[1] ?? null;
    const paceLike =
      insight.archetypeTheme === "pace-shift" ||
      insight.id === "change-point" ||
      /week/i.test(insight.heroMetric.unit);

    if (paceLike) {
      return when
        ? `Before ${when}: ${evidence.before}/week. After: ${evidence.after}/week — measured against your own earlier weeks.`
        : `Before: ${evidence.before}/week. After: ${evidence.after}/week — measured against your own earlier weeks.`;
    }

    if (insight.archetypeTheme === "personal-rhythm") {
      return `Baseline ${evidence.before} → ${evidence.after} on this developer's own days — not a generic calendar claim.`;
    }

    return `Moved from ${evidence.before} to ${evidence.after}, measured against this developer's own baseline.`;
  }

  const source = insight.whyItMatters || insight.interpretation || insight.discovery;
  const sentences = source.match(/[^.!?]+[.!?]+/g)?.map((part) => part.trim()) ?? [];
  if (sentences.length >= 2 && sentences[0].length + sentences[1].length <= 170) {
    return `${sentences[0]} ${sentences[1]}`;
  }
  if (sentences.length >= 1) return sentences[0];
  // Complete fragment fallback — no ellipsis cut.
  if (source.length <= 160) return source.endsWith(".") ? source : `${source}.`;
  return insight.discovery.endsWith(".") ? insight.discovery : `${insight.discovery}.`;
}
