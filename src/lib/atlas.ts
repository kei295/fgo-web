// Atlas Academy API（画面表示用のゲームマスターデータ）関連の型・定数。
//
// Atlas Academy APIへのリクエストはNext.jsのRoute Handler（/api/atlas/*）経由で行い、
// ブラウザからはそのRoute Handlerを呼ぶ。Laravel（fgo-api）には渡さない。

export type ServantSummary = {
  id: number;
  collectionNo: number;
  /** 英語名 */
  name: string;
  /** 日本語名 */
  originalName: string;
  /** Atlas Academyのクラス名（saber / alterEgo など） */
  className: string;
  rarity: number;
  attribute: string;
  face: string;
};

/** クラスタブの表示順・表示名。Atlas Academyのクラス名 → タブのキー */
export const CLASS_TABS = [
  { key: "saber", label: "セイバー" },
  { key: "archer", label: "アーチャー" },
  { key: "lancer", label: "ランサー" },
  { key: "rider", label: "ライダー" },
  { key: "caster", label: "キャスター" },
  { key: "assassin", label: "アサシン" },
  { key: "berserker", label: "バーサーカー" },
  { key: "shielder", label: "シールダー" },
  { key: "ruler", label: "ルーラー" },
  { key: "avenger", label: "アヴェンジャー" },
  { key: "alterEgo", label: "アルターエゴ" },
  { key: "moonCancer", label: "ムーンキャンサー" },
  { key: "foreigner", label: "フォーリナー" },
  { key: "pretender", label: "プリテンダー" },
  { key: "beast", label: "ビースト" },
] as const;

export type ClassTabKey = (typeof CLASS_TABS)[number]["key"];

/**
 * クラス名をクラスタブのキーに変換する。
 * Atlas Academy（alterEgo）とfgo-api（AlterEgo、ucfirst済み）の両方の表記を受け付ける。
 * beastEresh / unBeastOlgaMarie などのビースト派生クラスは「ビースト」にまとめる。
 */
export function classTabOf(className: string): ClassTabKey | null {
  const lower = className.toLowerCase();
  if (lower.includes("beast")) return "beast";
  return CLASS_TABS.find((tab) => tab.key.toLowerCase() === lower)?.key ?? null;
}

/** クラス名の日本語表示（未知のクラスはそのまま返す） */
export function classLabelOf(className: string): string {
  const key = classTabOf(className);
  return CLASS_TABS.find((tab) => tab.key === key)?.label ?? className;
}

export type NoblePhantasmCard = "Arts" | "Buster" | "Quick";

export type ServantDetail = {
  id: number;
  collectionNo: number;
  name: string;
  originalName: string;
  className: string;
  rarity: number;
  attribute: string;
  /** 霊基再臨段階ごとの立ち絵（stage: 1〜4） */
  ascensionImages: { stage: number; url: string }[];
  noblePhantasm: {
    name: string;
    originalName: string;
    ruby: string;
    rank: string;
    /** 対人宝具 など */
    type: string;
    card: NoblePhantasmCard | null;
  } | null;
  bondCraftEssence: {
    id: number;
    name: string;
    originalName: string;
    imageUrl: string | null;
  } | null;
};

const ATTRIBUTE_LABELS: Record<string, string> = {
  human: "人",
  sky: "天",
  earth: "地",
  star: "星",
  beast: "獣",
};

/** 属性の日本語表示 */
export function attributeLabelOf(attribute: string): string {
  return ATTRIBUTE_LABELS[attribute] ?? attribute;
}

export async function fetchServantSummaries(): Promise<ServantSummary[]> {
  const response = await fetch("/api/atlas/servants");
  if (!response.ok) {
    throw new Error("サーヴァント一覧の取得に失敗しました。");
  }
  return response.json();
}

/** サーヴァント詳細を取得する。存在しない（プレイアブルでない）場合はnull */
export async function fetchServantDetail(id: string): Promise<ServantDetail | null> {
  const response = await fetch(`/api/atlas/servants/${encodeURIComponent(id)}`);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error("サーヴァント詳細の取得に失敗しました。");
  }
  return response.json();
}
