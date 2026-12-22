/** Shared Open Graph card markup for next/og ImageResponse (Satori: flex-only layout). */

export function DefaultOgCard() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#0c0b09",
        color: "#f3eee4",
        padding: "56px 64px",
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -80,
          top: 80,
          width: 520,
          height: 72,
          background: "#d6ff3f",
          transform: "rotate(-8deg)",
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -60,
          bottom: 100,
          width: 380,
          height: 56,
          background: "#e4572e",
          transform: "rotate(10deg)",
          display: "flex",
        }}
      />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 22,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: "#d6ff3f",
          }}
        >
          GitWrap / 2026
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 18,
            opacity: 0.55,
            letterSpacing: "0.12em",
          }}
        >
          YEAR IN REVIEW
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
        <div style={{ display: "flex", fontSize: 36, fontStyle: "italic", opacity: 0.85 }}>
          The year, wrapped in ink.
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 120,
            fontWeight: 800,
            letterSpacing: "-0.06em",
            lineHeight: 0.85,
            marginTop: 12,
          }}
        >
          GITWRAP
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "1px solid rgba(243,238,228,0.25)",
          paddingTop: 20,
          width: "100%",
          fontSize: 18,
          letterSpacing: "0.08em",
          opacity: 0.7,
        }}
      >
        <div style={{ display: "flex" }}>Any GitHub username · shareable story</div>
        <div style={{ display: "flex" }}>GITWRAP · 2026</div>
      </div>
    </div>
  );
}

export function UsernameOgCard({ username }: { username: string }) {
  const handle = username.replace(/^@/, "").slice(0, 32);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "row",
        background: "#0c0b09",
        color: "#f3eee4",
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: "42%",
          height: "100%",
          background: "#d6ff3f",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 40px",
          color: "#0c0b09",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 18,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            opacity: 0.7,
          }}
        >
          GitWrap 2026
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            Wrapped for
          </div>
          <div
            style={{
              display: "flex",
              fontSize: handle.length > 16 ? 48 : 64,
              fontWeight: 800,
              letterSpacing: "-0.05em",
              lineHeight: 0.95,
              marginTop: 8,
            }}
          >
            @{handle}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 16, letterSpacing: "0.1em", opacity: 0.65 }}>
          GITWRAP · 2026
        </div>
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "48px 52px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -40,
            top: 60,
            width: 280,
            height: 48,
            background: "#e4572e",
            transform: "rotate(8deg)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 40,
            bottom: 80,
            width: 200,
            height: 36,
            background: "#3d6bf3",
            transform: "rotate(-6deg)",
            display: "flex",
          }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 22,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: "#d6ff3f",
          }}
        >
          Year in review
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 64,
            fontWeight: 800,
            letterSpacing: "-0.05em",
            lineHeight: 0.95,
            marginTop: 16,
            maxWidth: 560,
          }}
        >
          A story built from public GitHub signal.
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 24,
            fontStyle: "italic",
            marginTop: 20,
            opacity: 0.8,
          }}
        >
          Contributions · streak · languages · collectibles
        </div>
      </div>
    </div>
  );
}
