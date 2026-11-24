import { fetchAtlasJson, isPlayableServant } from "@/lib/atlas-server";
import type { NoblePhantasmCard, ServantDetail } from "@/lib/atlas";

type AtlasNiceServant = {
  id: number;
  collectionNo: number;
  name: string;
  originalName: string;
  type: string;
  flag: string;
  className: string;
  rarity: number;
  attribute: string;
  bondEquip?: number;
  noblePhantasms: {
    name: string;
    originalName: string;
    ruby: string;
    rank: string;
    type: string;
    card: string;
    priority?: number;
  }[];
  extraAssets: {
    charaGraph: { ascension?: Record<string, string> };
  };
};

type AtlasNiceEquip = {
  id: number;
  name: string;
  originalName: string;
  extraAssets: {
    charaGraph: { equip?: Record<string, string> };
    equipFace: { equip?: Record<string, string> };
  };
};

/**
 * 宝具カードの数値コード（FGOの内部コード）→ 表記。
 * fgo-api側の `ServantMapper::CARD_TYPES` と同じ対応。
 */
const CARD_TYPES: Record<string, NoblePhantasmCard> = {
  "1": "Arts",
  "2": "Buster",
  "3": "Quick",
};

export async function GET(_request: Request, ctx: RouteContext<"/api/atlas/servants/[id]">) {
  const { id } = await ctx.params;

  if (!/^\d+$/.test(id)) {
    return Response.json({ message: "サーヴァントが見つかりません。" }, { status: 404 });
  }

  let servant: AtlasNiceServant | null;
  try {
    servant = await fetchAtlasJson<AtlasNiceServant>(`/nice/JP/servant/${id}?lang=en`);
  } catch {
    return Response.json(
      { message: "Atlas Academy APIからの取得に失敗しました。" },
      { status: 502 },
    );
  }

  if (!servant || !isPlayableServant(servant)) {
    return Response.json({ message: "サーヴァントが見つかりません。" }, { status: 404 });
  }

  // 絆礼装は表示の補助なので、取得に失敗してもサーヴァント本体は返す
  const bondEquip = servant.bondEquip
    ? await fetchAtlasJson<AtlasNiceEquip>(`/nice/JP/equip/${servant.bondEquip}?lang=en`).catch(
        () => null,
      )
    : null;

  // 宝具強化などで複数ある場合は、priorityが最も高いもの（現在の宝具）を採用する
  const noblePhantasm = [...servant.noblePhantasms].sort(
    (a, b) => (b.priority ?? 0) - (a.priority ?? 0),
  )[0];

  const ascensionImages = Object.entries(servant.extraAssets.charaGraph.ascension ?? {})
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([stage, url]) => ({ stage: Number(stage), url }));

  const detail: ServantDetail = {
    id: servant.id,
    collectionNo: servant.collectionNo,
    name: servant.name,
    originalName: servant.originalName,
    className: servant.className,
    rarity: servant.rarity,
    attribute: servant.attribute,
    ascensionImages,
    noblePhantasm: noblePhantasm
      ? {
          name: noblePhantasm.name,
          originalName: noblePhantasm.originalName,
          ruby: noblePhantasm.ruby,
          rank: noblePhantasm.rank,
          type: noblePhantasm.type,
          card: CARD_TYPES[noblePhantasm.card] ?? null,
        }
      : null,
    bondCraftEssence: bondEquip
      ? {
          id: bondEquip.id,
          name: bondEquip.name,
          originalName: bondEquip.originalName,
          imageUrl:
            bondEquip.extraAssets.charaGraph.equip?.[bondEquip.id] ??
            bondEquip.extraAssets.equipFace.equip?.[bondEquip.id] ??
            null,
        }
      : null,
  };

  return Response.json(detail);
}
