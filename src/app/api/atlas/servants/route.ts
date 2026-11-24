import { fetchAtlasJson, isPlayableServant } from "@/lib/atlas-server";
import type { ServantSummary } from "@/lib/atlas";

type AtlasBasicServant = {
  id: number;
  collectionNo: number;
  name: string;
  originalName: string;
  type: string;
  flag: string;
  className: string;
  rarity: number;
  attribute: string;
  face: string;
};

export async function GET() {
  let entries: AtlasBasicServant[] | null;
  try {
    entries = await fetchAtlasJson<AtlasBasicServant[]>("/export/JP/basic_servant_lang_en.json");
  } catch {
    entries = null;
  }

  if (!entries) {
    return Response.json(
      { message: "Atlas Academy APIからの取得に失敗しました。" },
      { status: 502 },
    );
  }

  const servants: ServantSummary[] = entries
    .filter(isPlayableServant)
    .map((entry) => ({
      id: entry.id,
      collectionNo: entry.collectionNo,
      name: entry.name,
      originalName: entry.originalName,
      className: entry.className,
      rarity: entry.rarity,
      attribute: entry.attribute,
      face: entry.face,
    }))
    .sort((a, b) => a.collectionNo - b.collectionNo);

  return Response.json(servants);
}
