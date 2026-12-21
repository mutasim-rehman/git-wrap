import type { Achievement, WrapData } from "@/lib/types";
import { formatNumber } from "@/lib/format";

export function deriveAchievements(data: Omit<WrapData, "achievements" | "slides" | "archetype"> & {
  archetype?: WrapData["archetype"];
}): Achievement[] {
  const earned: Achievement[] = [];
  const total = data.contributions.total ?? 0;
  const streak = data.rhythm?.longestStreak ?? 0;
  const languages = data.languages.length;
  const newRepos = data.shipped.newRepos.length;
  const merged = data.collaboration.mergedPullRequests ?? 0;
  const external = data.collaboration.externalPullRequests ?? 0;
  const reviews = data.collaboration.reviews ?? 0;
  const stars = data.shipped.totalStars;
  const months = data.rhythm?.monthsActive ?? 0;
  const activeDays = data.rhythm?.activeDays ?? 0;

  if (total >= 1) {
    earned.push({
      id: "first-light",
      title: "First Light",
      description: "At least one contribution landed on the calendar.",
      evidence: `${formatNumber(total)} contributions`,
    });
  }
  if (total >= 100) {
    earned.push({
      id: "century",
      title: "Century",
      description: "One hundred or more contributions this year.",
      evidence: `${formatNumber(total)} contributions`,
    });
  }
  if (total >= 1000) {
    earned.push({
      id: "four-digits",
      title: "Four Digits",
      description: "A four-digit contribution year.",
      evidence: `${formatNumber(total)} contributions`,
    });
  }
  if (streak >= 7) {
    earned.push({
      id: "week-streak",
      title: "Seven-Day Chain",
      description: "A full week of consecutive contribution days.",
      evidence: `${streak}-day longest streak`,
    });
  }
  if (streak >= 30) {
    earned.push({
      id: "month-streak",
      title: "Month of Fire",
      description: "Thirty consecutive active days.",
      evidence: `${streak}-day longest streak`,
    });
  }
  if (streak >= 100) {
    earned.push({
      id: "hundred-streak",
      title: "Hundredfold",
      description: "One hundred consecutive active days.",
      evidence: `${streak}-day longest streak`,
    });
  }
  if (languages >= 4) {
    earned.push({
      id: "polyglot",
      title: "Four Tongues",
      description: "Original repositories used four or more primary languages.",
      evidence: `${languages} languages`,
    });
  }
  if (newRepos >= 3) {
    earned.push({
      id: "ship-it",
      title: "Ship It",
      description: "Three or more original repositories created this year.",
      evidence: `${newRepos} new repositories`,
    });
  }
  if (merged >= 1) {
    earned.push({
      id: "merged",
      title: "Merged",
      description: "At least one pull request merged this year.",
      evidence: `${formatNumber(merged)} merged PRs`,
    });
  }
  if (external >= 1) {
    earned.push({
      id: "collaborator",
      title: "Cross-Repo",
      description: "Opened a pull request on someone else's repository.",
      evidence: `${formatNumber(external)} external PRs`,
    });
  }
  if (stars >= 10) {
    earned.push({
      id: "star-magnet",
      title: "Star Magnet",
      description: "Original public repositories collected ten or more stars.",
      evidence: `${formatNumber(stars)} stars`,
    });
  }
  if (months >= 10) {
    earned.push({
      id: "year-round",
      title: "Year-Round",
      description: "Contributions appeared in at least ten months.",
      evidence: `${months} active months`,
    });
  }
  if (reviews >= 5) {
    earned.push({
      id: "reviewer",
      title: "Second Pair of Eyes",
      description: "Reviewed five or more pull requests.",
      evidence: `${formatNumber(reviews)} PRs reviewed`,
    });
  }
  if (activeDays >= 200) {
    earned.push({
      id: "almost-every-day",
      title: "Almost Every Day",
      description: "Active on 200 or more days.",
      evidence: `${activeDays} active days`,
    });
  }

  return earned;
}
