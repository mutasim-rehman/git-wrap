import type { SlideId, WrapData } from "@/lib/types";

export function selectSlides(data: Omit<WrapData, "slides">): SlideId[] {
  if (data.emptyYear) {
    return ["opening", "empty", "finale"];
  }

  const slides: SlideId[] = ["opening"];

  if (data.contributions.total != null) slides.push("activity");
  if (data.rhythm && data.rhythm.activeDays > 0) slides.push("rhythm");
  if (data.contributions.days.length > 0 && (data.contributions.total ?? 0) > 0) {
    slides.push("cadence");
  }
  if (data.languages.length > 0) slides.push("languages");
  if (data.shipped.newRepos.length > 0 || data.shipped.topRepos.length > 0) {
    slides.push("shipped");
  }
  const collab = data.collaboration;
  if (
    (collab.pullRequests ?? 0) > 0 ||
    (collab.issues ?? 0) > 0 ||
    (collab.reviews ?? 0) > 0 ||
    (collab.externalPullRequests ?? 0) > 0
  ) {
    slides.push("collab");
  }
  slides.push("archetype");
  if (data.achievements.length > 0) slides.push("achievements");
  slides.push("finale");
  return slides;
}
