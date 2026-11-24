"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { ApiError, userServantsApi, type UserServant } from "@/lib/api";
import {
  CLASS_TABS,
  classTabOf,
  fetchServantSummaries,
  type ClassTabKey,
  type ServantSummary,
} from "@/lib/atlas";

const RARITIES = [5, 4, 3, 2, 1, 0] as const;

export default function ServantsPage() {
  const { user, isLoading } = useRequireAuth();

  const [servants, setServants] = useState<ServantSummary[]>([]);
  const [owned, setOwned] = useState<Map<number, UserServant>>(new Map());
  const [isFetching, setIsFetching] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<number>>(new Set());

  const [classTab, setClassTab] = useState<ClassTabKey | "all">("all");
  const [rarities, setRarities] = useState<Set<number>>(new Set());
  const [query, setQuery] = useState("");
  const [ownedOnly, setOwnedOnly] = useState(false);

  useEffect(() => {
    if (!user) return;
    let ignore = false;

    async function load() {
      try {
        const [summaries, userServants] = await Promise.all([
          fetchServantSummaries(),
          userServantsApi.list(),
        ]);
        if (ignore) return;
        setServants(summaries);
        setOwned(new Map(userServants.map((us) => [us.servant_id, us])));
        setLoadError(null);
      } catch {
        if (!ignore) setLoadError("サーヴァント一覧の読み込みに失敗しました。再読み込みしてください。");
      } finally {
        if (!ignore) setIsFetching(false);
      }
    }

    load();

    return () => {
      ignore = true;
    };
  }, [user]);

  const filteredServants = useMemo(() => {
    const trimmedQuery = query.trim();
    const lowerQuery = trimmedQuery.toLowerCase();

    return servants.filter((servant) => {
      if (classTab !== "all" && classTabOf(servant.className) !== classTab) return false;
      if (rarities.size > 0 && !rarities.has(servant.rarity)) return false;
      if (ownedOnly && !owned.has(servant.id)) return false;
      if (
        trimmedQuery &&
        !servant.name.toLowerCase().includes(lowerQuery) &&
        !servant.originalName.includes(trimmedQuery)
      ) {
        return false;
      }
      return true;
    });
  }, [servants, classTab, rarities, query, ownedOnly, owned]);

  // 手持ちに対応する絆礼装（図鑑番号順）
  const bondCraftEssences = useMemo(
    () =>
      [...owned.values()]
        .map((us) => us.servant)
        .filter((servant) => servant.bond_ce_id !== null)
        .sort((a, b) => a.collection_no - b.collection_no),
    [owned],
  );

  function toggleRarity(rarity: number) {
    setRarities((current) => {
      const next = new Set(current);
      if (next.has(rarity)) {
        next.delete(rarity);
      } else {
        next.add(rarity);
      }
      return next;
    });
  }

  /** 登録・登録解除の処理中は該当カードのボタンを無効化する */
  async function withPending(servantId: number, action: () => Promise<void>) {
    setActionError(null);
    setPendingIds((current) => new Set(current).add(servantId));
    try {
      await action();
    } finally {
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(servantId);
        return next;
      });
    }
  }

  function handleRegister(servantId: number) {
    return withPending(servantId, async () => {
      try {
        const userServant = await userServantsApi.add(servantId);
        setOwned((current) => new Map(current).set(servantId, userServant));
      } catch (error) {
        if (error instanceof ApiError) {
          setActionError(error.errors?.servant_id?.[0] ?? error.message);
        } else {
          setActionError("登録に失敗しました。時間をおいて再度お試しください。");
        }
      }
    });
  }

  function handleRemove(servant: ServantSummary) {
    if (!window.confirm(`${servant.originalName} を手持ちから登録解除しますか？`)) return;

    return withPending(servant.id, async () => {
      const removeFromOwned = () =>
        setOwned((current) => {
          const next = new Map(current);
          next.delete(servant.id);
          return next;
        });

      try {
        await userServantsApi.remove(servant.id);
        removeFromOwned();
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          // 別タブ等で既に解除済み。画面の表示だけ合わせる
          removeFromOwned();
        } else {
          setActionError("登録解除に失敗しました。時間をおいて再度お試しください。");
        }
      }
    });
  }

  if (isLoading || !user) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-sm text-neutral-500">読み込み中...</p>
      </main>
    );
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h1 className="text-2xl font-bold">サーヴァント一覧</h1>
          {!isFetching && !loadError && (
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              所持 {owned.size} / 全 {servants.length} 騎
            </p>
          )}
        </div>

        {/* クラスタブ */}
        <div role="tablist" aria-label="クラス" className="flex flex-wrap gap-2">
          {[{ key: "all" as const, label: "全クラス" }, ...CLASS_TABS].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={classTab === tab.key}
              onClick={() => setClassTab(tab.key)}
              className={`rounded-full border px-3 py-1 text-sm ${
                classTab === tab.key
                  ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900"
                  : "border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* レアリティ・名前・手持ちフィルター */}
        <div className="flex flex-wrap items-center gap-4">
          <div role="group" aria-label="レアリティ" className="flex flex-wrap items-center gap-2">
            {RARITIES.map((rarity) => (
              <button
                key={rarity}
                type="button"
                aria-pressed={rarities.has(rarity)}
                onClick={() => toggleRarity(rarity)}
                className={`rounded-md border px-2.5 py-1 text-sm ${
                  rarities.has(rarity)
                    ? "border-amber-500 bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200"
                    : "border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
                }`}
              >
                ★{rarity}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="名前で検索（日本語 / 英語）"
            aria-label="名前で検索"
            className="w-full max-w-xs rounded-md border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={ownedOnly}
              onChange={(e) => setOwnedOnly(e.target.checked)}
            />
            手持ちのみ表示
          </label>
        </div>

        {actionError && (
          <p role="alert" className="text-sm text-red-600">
            {actionError}
          </p>
        )}

        {isFetching ? (
          <p className="text-sm text-neutral-500">サーヴァントを読み込み中...</p>
        ) : loadError ? (
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
        ) : filteredServants.length === 0 ? (
          <p className="text-sm text-neutral-500">条件に一致するサーヴァントはいません。</p>
        ) : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {filteredServants.map((servant) => (
              <ServantCard
                key={servant.id}
                servant={servant}
                isOwned={owned.has(servant.id)}
                isPending={pendingIds.has(servant.id)}
                onRegister={() => handleRegister(servant.id)}
                onRemove={() => handleRemove(servant)}
              />
            ))}
          </ul>
        )}

        {/* 手持ちに対応する絆礼装 */}
        <section className="mt-4 border-t border-neutral-200 pt-6 dark:border-neutral-800">
          <h2 className="mb-3 text-lg font-bold">
            手持ちに対応する絆礼装（{bondCraftEssences.length}）
          </h2>
          {bondCraftEssences.length === 0 ? (
            <p className="text-sm text-neutral-500">
              サーヴァントを手持ちに登録すると、対応する絆礼装がここに表示されます。
            </p>
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
              {bondCraftEssences.map((servant) => (
                <li key={servant.id} className="flex flex-col items-center gap-1 text-center">
                  {servant.bond_ce_image_url && (
                    <Image
                      src={servant.bond_ce_image_url}
                      alt={servant.bond_ce_name ?? ""}
                      // Atlas AcademyのEquipFacesは150x68の横長画像
                      width={150}
                      height={68}
                      className="h-auto w-full max-w-[150px] rounded-md"
                    />
                  )}
                  <p className="line-clamp-2 text-xs font-medium">{servant.bond_ce_name}</p>
                  <p className="line-clamp-1 text-[11px] text-neutral-500">{servant.name}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

function ServantCard({
  servant,
  isOwned,
  isPending,
  onRegister,
  onRemove,
}: {
  servant: ServantSummary;
  isOwned: boolean;
  isPending: boolean;
  onRegister: () => void;
  onRemove: () => void;
}) {
  return (
    <li
      className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-center ${
        isOwned
          ? "border-green-500 bg-green-50 dark:border-green-600 dark:bg-green-950/40"
          : "border-neutral-200 dark:border-neutral-800"
      }`}
    >
      <Link href={`/servants/${servant.id}`} className="relative block">
        <Image
          src={servant.face}
          alt={servant.originalName}
          width={96}
          height={96}
          className="rounded-md"
        />
        {isOwned && (
          <span
            aria-hidden
            className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-green-600 text-sm font-bold text-white"
          >
            ✓
          </span>
        )}
      </Link>
      <div className="w-full">
        <p className="line-clamp-2 text-xs font-medium" title={servant.name}>
          {servant.originalName}
        </p>
        <p className="text-[11px] text-amber-600">{"★".repeat(servant.rarity) || "★0"}</p>
      </div>
      {isOwned ? (
        <>
          <span className="text-xs font-semibold text-green-700 dark:text-green-400">✓ 所持済み</span>
          <button
            type="button"
            onClick={onRemove}
            disabled={isPending}
            className="rounded-md border border-red-300 px-2.5 py-0.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            {isPending ? "解除中..." : "登録解除"}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={onRegister}
          disabled={isPending}
          className="rounded-md bg-neutral-900 px-3 py-1 text-xs font-semibold text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {isPending ? "登録中..." : "登録"}
        </button>
      )}
    </li>
  );
}
