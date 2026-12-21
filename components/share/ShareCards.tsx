"use client";

import { formatNumber } from "@/lib/format";
import type { WrapData } from "@/lib/types";

export type ShareFormat = "square" | "story" | "landscape";

export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  landscape: { width: 1200, height: 630 },
};

export function ShareCard({
  data,
  format,
}: {
  data: WrapData;
  format: ShareFormat;
}) {
  const { width, height } = SHARE_SIZES[format];
  const total = data.contributions.total;
  const streak = data.rhythm?.longestStreak;
  const language = data.languages[0]?.name;
  const isStory = format === "story";
  const isLandscape = format === "landscape";

  return (
    <div
      style={{
        width,
        height,
        background: "#0c0b09",
        color: "#f3eee4",
        position: "relative",
        overflow: "hidden",
        fontFamily: "Syne, sans-serif",
        padding: isLandscape ? 48 : 64,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -40,
          top: isStory ? 220 : 80,
          width: "70%",
          height: isLandscape ? 70 : 90,
          background: "#d6ff3f",
          transform: "rotate(-8deg)",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -30,
          bottom: isStory ? 280 : 90,
          width: "48%",
          height: 54,
          background: "#ff4a2a",
          transform: "rotate(10deg)",
        }}
      />

      <div style={{ position: "relative", display: "flex", justifyContent: "space-between" }}>
        <div
          style={{
            fontFamily: "IBM Plex Mono, monospace",
            letterSpacing: "0.24em",
            fontSize: isLandscape ? 16 : 18,
            color: "#d6ff3f",
          }}
        >
          GITWRAP / {data.year}
        </div>
        <div
          style={{
            fontFamily: "IBM Plex Mono, monospace",
            fontSize: isLandscape ? 16 : 18,
            opacity: 0.7,
          }}
        >
          @{data.profile.login}
        </div>
      </div>

      <div style={{ position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data.profile.avatarUrl}
            alt=""
            crossOrigin="anonymous"
            style={{
              width: isLandscape ? 72 : 96,
              height: isLandscape ? 72 : 96,
              objectFit: "cover",
              border: "3px solid #d6ff3f",
            }}
          />
          <div>
            <div
              style={{
                fontSize: isLandscape ? 36 : isStory ? 64 : 52,
                fontWeight: 800,
                lineHeight: 0.95,
                letterSpacing: "-0.04em",
              }}
            >
              {data.profile.name || data.profile.login}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: "Instrument Serif, serif",
                fontStyle: "italic",
                fontSize: isLandscape ? 24 : 32,
                color: "#e7dcc8",
              }}
            >
              {data.archetype.title}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: isLandscape ? 28 : 48,
            display: "grid",
            gridTemplateColumns: isLandscape ? "repeat(4, minmax(0, 1fr))" : "repeat(2, minmax(0, 1fr))",
            gap: isLandscape ? 16 : 24,
          }}
        >
          <Stat label="Contributions" value={total == null ? "—" : formatNumber(total)} />
          {streak != null && streak > 0 ? (
            <Stat label="Longest streak" value={`${streak} days`} />
          ) : null}
          {language ? <Stat label="Top language" value={language} /> : null}
          {data.shipped.totalStars > 0 ? (
            <Stat label="Repo stars" value={formatNumber(data.shipped.totalStars)} />
          ) : null}
          {data.collaboration.pullRequests ? (
            <Stat
              label="Pull requests"
              value={formatNumber(data.collaboration.pullRequests)}
            />
          ) : null}
        </div>
      </div>

      <div
        style={{
          position: "relative",
          fontFamily: "IBM Plex Mono, monospace",
          fontSize: 16,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          opacity: 0.7,
        }}
      >
        gitwrap · verified github data
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ borderTop: "1px solid rgba(243,238,228,0.25)", paddingTop: 12 }}>
      <div
        style={{
          fontFamily: "IBM Plex Mono, monospace",
          fontSize: 14,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          opacity: 0.65,
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 6,
          fontSize: 28,
          fontWeight: 800,
          lineHeight: 1.05,
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </div>
    </div>
  );
}
