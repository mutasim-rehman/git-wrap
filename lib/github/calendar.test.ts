import { describe, expect, it } from "vitest";
import { parseContributionHtml } from "./calendar";

const fixture = `
<h2 tabindex="-1" id="js-contribution-activity-description" class="f4 text-normal mb-2">
  12
  contributions
  in 2026
</h2>
<td class="ContributionCalendar-day" data-date="2026-01-04" id="contribution-day-component-0-1" data-level="0"></td>
<td class="ContributionCalendar-day" data-date="2026-01-05" id="contribution-day-component-1-1" data-level="2"></td>
<td class="ContributionCalendar-day" data-date="2025-12-31" id="contribution-day-component-9-9" data-level="4"></td>
<tool-tip for="contribution-day-component-0-1">No contributions on January 4th.</tool-tip>
<tool-tip for="contribution-day-component-1-1">12 contributions on January 5th.</tool-tip>
`;

describe("parseContributionHtml", () => {
  it("reads heading totals and tooltip counts for the requested year", () => {
    const result = parseContributionHtml(fixture, 2026);
    expect(result.total).toBe(12);
    expect(result.days).toHaveLength(2);
    expect(result.days[0]).toMatchObject({ date: "2026-01-04", count: 0, level: 0 });
    expect(result.days[1]).toMatchObject({ date: "2026-01-05", count: 12, level: 2 });
  });
});
