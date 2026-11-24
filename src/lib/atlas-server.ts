// Atlas Academy APIを呼ぶRoute Handler（/api/atlas/*）でのみ使うサーバー側の定数・関数。

export const ATLAS_ACADEMY_URL = "https://api.atlasacademy.io";

// マスターデータは頻繁に変わらないため1日キャッシュする
export const ATLAS_REVALIDATE_SECONDS = 86400;

/**
 * プレイアブルなサーヴァントか判定する。
 * fgo-api側の `AtlasAcademyClient::isPlayableServant()` と同じ条件にして、
 * Laravelの `servants` テーブルとIDの集合を一致させる。
 */
export function isPlayableServant(entry: {
  type: string;
  flag: string;
  collectionNo: number;
}): boolean {
  return (
    (entry.type === "normal" || entry.type === "heroine") &&
    entry.flag === "normal" &&
    entry.collectionNo > 0
  );
}

/** Atlas Academy APIからJSONを取得する（404はnull） */
export async function fetchAtlasJson<T>(path: string): Promise<T | null> {
  const response = await fetch(`${ATLAS_ACADEMY_URL}${path}`, {
    next: { revalidate: ATLAS_REVALIDATE_SECONDS },
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Atlas Academy API error: ${response.status} ${path}`);
  }
  return response.json();
}
