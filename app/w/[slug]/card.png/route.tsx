import { ImageResponse } from "next/og";
import { emptyMockWrap, mockWrap } from "../../../../lib/mock";
import { getWrap } from "../../../../lib/storage";

export const dynamic = "force-dynamic";

async function findWrap(slug: string): Promise<Wrap | null> {
  if (slug === "demo") return mockWrap;
  if (slug === "demo-empty") return emptyMockWrap;
  return getWrap(slug);
}

const number = (value: number) => new Intl.NumberFormat("en").format(value);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const wrap = await findWrap(slug);
  if (!wrap) return new Response("Wrap not found", { status: 404 });

  const { profile, stats, archetype } = wrap;
  const tiles = [
    { label: "POSTS", value: number(stats.postCount), color: "#dfff5e" },
    { label: "REACTIONS", value: number(stats.totalReactions), color: "#6cd36b" },
    { label: "BEST MONTH", value: stats.bestMonth.month, color: "#ec5dae" },
    { label: "BEST DAY", value: stats.bestDay.day, color: "#c6b6f8" },
    { label: "STREAK", value: stats.longestStreak ? `${stats.longestStreak.weeks} weeks` : "—", color: "#ee733a" },
    { label: "YOUR TYPE", value: archetype.archetype, color: "#f4f2ec" },
  ];

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 62, background: "#0c0c0c", color: "#f4f2ec", fontFamily: "Arial, sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 44 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 14, background: "#dfff5e", color: "#0c0c0c", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 32 }}>Y</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 18, fontWeight: 800, letterSpacing: 2 }}>YEAR IN POSTS<span style={{ color: "#999", fontSize: 14, fontWeight: 500, marginTop: 8 }}>2026 LINKEDIN RECAP</span></div>
        </div>
        <div style={{ color: "#dfff5e", fontSize: 22, fontWeight: 800 }}>MY 2026</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 36 }}>
        {profile.profilePicture ? <img src={profile.profilePicture} width={112} height={112} style={{ borderRadius: 56, objectFit: "cover" }} /> : <div style={{ width: 112, height: 112, borderRadius: 56, background: "#3339f1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 46, fontWeight: 800 }}>{profile.firstName.slice(0, 1)}</div>}
        <div style={{ display: "flex", flexDirection: "column", fontSize: 40, fontWeight: 800 }}>{profile.name}<span style={{ color: "#aaa", fontSize: 20, fontWeight: 500, marginTop: 8 }}>{profile.handle ? `@${profile.handle}` : "Your year on the feed"}</span></div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1 }}>
        {[0, 1, 2].map((row) => <div key={row} style={{ display: "flex", gap: 14, flex: 1 }}>
          {tiles.slice(row * 2, row * 2 + 2).map((tile) => <div key={tile.label} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 25, borderRadius: 24, background: tile.color, color: "#0c0c0c", flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: 2 }}>{tile.label}</div>
            <div style={{ fontSize: tile.value.length > 17 ? 28 : 40, lineHeight: 1.1, fontWeight: 900 }}>{tile.value}</div>
          </div>)}
        </div>)}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", color: "#aaa", fontSize: 16, marginTop: 30 }}><span>{process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//, "") || "yearinposts.com"}</span><span>NOT AFFILIATED WITH LINKEDIN</span></div>
    </div>,
    { width: 1080, height: 1350, headers: { "Cache-Control": slug.startsWith("demo") ? "public, max-age=300" : "no-store" } },
  );
}
