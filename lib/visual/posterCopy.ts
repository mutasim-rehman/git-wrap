import type { WrapData } from "@/lib/types";

/**
 * Crisp poster body grounded in the narrative plan.
 * Prefers distinct poster highlights over repeating a single insight.
 */
export function posterTakeaway(data: WrapData): string {
  if (data.narrative?.identityNarrative) {
    const text = data.narrative.identityNarrative;
    if (text.length <= 180) return text.endsWith(".") ? text : `${text}.`;
    const sentences = text.match(/[^.!?]+[.!?]+/g)?.map((part) => part.trim()) ?? [];
    if (sentences[0]) return sentences[0];
  }

  const lead = data.narrative?.posterHighlights?.[0];
  if (lead) {
    return `${lead.value} — ${lead.label}${lead.detail ? ` (${lead.detail})` : ""}.`;
  }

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
  }

  const source = insight.whyItMatters || insight.interpretation || insight.discovery;
  const sentences = source.match(/[^.!?]+[.!?]+/g)?.map((part) => part.trim()) ?? [];
  if (sentences.length >= 1) return sentences[0];
  if (source.length <= 160) return source.endsWith(".") ? source : `${source}.`;
  return insight.discovery.endsWith(".") ? insight.discovery : `${insight.discovery}.`;
}
