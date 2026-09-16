import { decodeSharedTest } from "@/lib/share";
import ShareViewer from "./ShareViewer";

export default async function SharedResultPage({
  params,
}: {
  params: Promise<{ data: string }>;
}) {
  const { data } = await params;
  let raw = data;
  try {
    raw = decodeURIComponent(data);
  } catch {
    // malformed percent-encoding; use the raw segment as-is
  }
  const shared = decodeSharedTest(raw);
  return <ShareViewer shared={shared} />;
}

export const metadata = {
  title: "Shared Result · CBSE Prep",
};