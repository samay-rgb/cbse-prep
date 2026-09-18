import { ImageResponse } from "next/og";
import { getStats } from "@/lib/data";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME} — CBSE Class 12 self-assessment platform`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const totalQuestions = getStats().totalQuestions;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 88px",
          background:
            "linear-gradient(135deg, #1e1b4b 0%, #312e81 45%, #4f46e5 100%)",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              fontSize: 34,
              letterSpacing: 4,
              fontWeight: 600,
              color: "#c7d2fe",
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#818cf8",
                color: "#1e1b4b",
                fontSize: 30,
              }}
            >
              B
            </div>
            CBSE CLASS 12
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              alignItems: "flex-start",
            }}
          >
            <div style={{ display: "flex", fontSize: 128, fontWeight: 800, letterSpacing: -2 }}>
              {SITE_NAME}
            </div>
            <div
              style={{
                display: "flex",
                marginLeft: 6,
                fontSize: 52,
                fontWeight: 500,
                color: "#e0e7ff",
              }}
            >
              Self-assessment · Practice tests · Analytics
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 48,
            marginTop: 48,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              fontSize: 60,
              fontWeight: 800,
            }}
          >
            {totalQuestions}
            <span style={{ fontSize: 30, fontWeight: 500, color: "#c7d2fe" }}>
              NCERT-aligned questions
            </span>
          </div>
          <div style={{ width: 2, height: 84, background: "#6366f1" }} />
          <div style={{ display: "flex", flexDirection: "column", fontSize: 30, fontWeight: 500, color: "#e0e7ff", gap: 4 }}>
            <span>English · Mathematics · History</span>
            <span>Geography · Political Science</span>
          </div>
        </div>
      </div>
    ),
    size
  );
}