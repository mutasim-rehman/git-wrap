export type ShareFormat = "square" | "story" | "landscape";

export type ShareArtifact =
  | "year"
  | "identity"
  | "discovery"
  | "achievement";

export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  landscape: { width: 1200, height: 630 },
};

export const SHARE_ARTIFACT_LABELS: Record<ShareArtifact, string> = {
  year: "Year in Review",
  identity: "Identity Artwork",
  discovery: "Signature Discovery",
  achievement: "Collectible Card",
};
