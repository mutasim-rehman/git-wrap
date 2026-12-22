/** Bespoke editorial WebP paths for Story Identity + Collectibles. */

const ARCHETYPE_ART: Record<string, string> = {
  "serial-launcher": "/artwork/archetypes/serial-launcher.webp",
  "flagship-focuser": "/artwork/archetypes/flagship-focuser.webp",
  "burst-sprinter": "/artwork/archetypes/burst-sprinter.webp",
  "open-source-bridge": "/artwork/archetypes/open-source-bridge.webp",
  "wide-palette": "/artwork/archetypes/wide-palette.webp",
  "steady-craft": "/artwork/archetypes/steady-craft.webp",
  "measured-builder": "/artwork/archetypes/measured-builder.webp",
  // Aliases → available plates
  "late-surge": "/artwork/archetypes/burst-sprinter.webp",
  "revisit-builder": "/artwork/archetypes/steady-craft.webp",
  "periodic-builder": "/artwork/archetypes/measured-builder.webp",
  "quiet-year": "/artwork/archetypes/measured-builder.webp",
};

const COLLECTIBLE_ART: Record<string, string> = {
  "outlier-week": "/artwork/collectibles/outlier-week.webp",
  "polyglot-shift": "/artwork/collectibles/polyglot-shift.webp",
  "open-source-bridge": "/artwork/collectibles/open-source-bridge.webp",
  "phoenix-comeback": "/artwork/collectibles/phoenix-comeback.webp",
  "weekend-architect": "/artwork/collectibles/weekend-architect.webp",
  "time-traveler": "/artwork/collectibles/time-traveler.webp",
  "four-digits": "/artwork/collectibles/four-digits.webp",
  "ship-it": "/artwork/collectibles/ship-it.webp",
  "star-magnet": "/artwork/collectibles/star-magnet.webp",
  // Secondary / legacy badges
  century: "/artwork/collectibles/four-digits.webp",
  "first-light": "/artwork/collectibles/four-digits.webp",
  polyglot: "/artwork/collectibles/polyglot-shift.webp",
  "week-streak": "/artwork/collectibles/time-traveler.webp",
  "month-streak": "/artwork/collectibles/time-traveler.webp",
  "hundred-streak": "/artwork/collectibles/time-traveler.webp",
  "year-round": "/artwork/collectibles/time-traveler.webp",
  "almost-every-day": "/artwork/collectibles/time-traveler.webp",
  merged: "/artwork/collectibles/open-source-bridge.webp",
  collaborator: "/artwork/collectibles/open-source-bridge.webp",
  reviewer: "/artwork/collectibles/open-source-bridge.webp",
};

export function archetypeArtworkSrc(archetypeId: string): string {
  return ARCHETYPE_ART[archetypeId] ?? ARCHETYPE_ART["measured-builder"]!;
}

export function collectibleArtworkSrc(achievementId: string): string {
  return COLLECTIBLE_ART[achievementId] ?? COLLECTIBLE_ART["ship-it"]!;
}

export function roundPercent(share: number): number {
  return Math.round(share * 100);
}

export function formatWeight(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (Math.abs(value) >= 100) return String(Math.round(value));
  if (Math.abs(value) >= 10) return value.toFixed(1);
  return value.toFixed(1);
}
