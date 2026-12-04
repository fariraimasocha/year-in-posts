import { notFound } from "next/navigation";
import { getWrap } from "../../../lib/storage";
import { mockWrap, emptyMockWrap } from "../../../lib/mock";
import StoryPlayer from "../../../components/StoryPlayer";

export default async function WrapPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mock?: string; s?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const demo = query.mock === "1" && slug === "demo";
  const wrap = demo ? mockWrap : slug === "demo-empty" && query.mock === "1" ? emptyMockWrap : await getWrap(slug);
  if (!wrap) notFound();
  return <StoryPlayer wrap={wrap} initialSlide={query.s ?? "year"} />;
}
