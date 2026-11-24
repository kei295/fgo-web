"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { ApiError, userServantsApi, type UserServant } from "@/lib/api";
import { classLabelOf, fetchServantSummaries } from "@/lib/atlas";

export default function MyServantsPage() {
  const { user, isLoading } = useRequireAuth();

  const [userServants, setUserServants] = useState<UserServant[]>([]);
  // servant_id → 日本語名（fgo-apiの `servants` テーブルは英語名のみ保持しているため）
  const [japaneseNames, setJapaneseNames] = useState<Map<number, string>>(new Map());
  const [isFetching, setIsFetching] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!user) return;
    let ignore = false;

    async function load() {
      try {
        const [owned, summaries] = await Promise.all([
          userServantsApi.list(),
          // 日本語名は表示の補助なので、取得に失敗しても英語名で表示を続ける
          fetchServantSummaries().catch(() => []),
        ]);
        if (ignore) return;
        setUserServants(owned);
        setJapaneseNames(new Map(summaries.map((s) => [s.id, s.originalName])));
        setLoadError(null);
      } catch {
        if (!ignore) setLoadError("所持サーヴァントの読み込みに失敗しました。再読み込みしてください。");
      } finally {
        if (!ignore) setIsFetching(false);
      }
    }

    load();

    return () => {
      ignore = true;
    };
  }, [user]);

  // 図鑑番号順
  const sortedUserServants = useMemo(
    () =>
      [...userServants].sort((a, b) => a.servant.collection_no - b.servant.collection_no),
    [userServants],
  );

  async function handleRemove(userServant: UserServant) {
    const name = japaneseNames.get(userServant.servant_id) ?? userServant.servant.name;
    if (!window.confirm(`${name} を手持ちから登録解除しますか？`)) return;

    const servantId = userServant.servant_id;
    setActionError(null);
    setRemovingIds((current) => new Set(current).add(servantId));

    try {
      await userServantsApi.remove(servantId);
      setUserServants((current) => current.filter((us) => us.servant_id !== servantId));
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        // 別タブ等で既に解除済み。画面の表示だけ合わせる
        setUserServants((current) => current.filter((us) => us.servant_id !== servantId));
      } else {
        setActionError("登録解除に失敗しました。時間をおいて再度お試しください。");
      }
    } finally {
      setRemovingIds((current) => {
        const next = new Set(current);
        next.delete(servantId);
        return next;
      });
    }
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
          <h1 className="text-2xl font-bold">所持サーヴァント</h1>
          {!isFetching && !loadError && (
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              所持 {userServants.length} 騎
            </p>
          )}
        </div>

        {actionError && (
          <p role="alert" className="text-sm text-red-600">
            {actionError}
          </p>
        )}

        {isFetching ? (
          <p className="text-sm text-neutral-500">所持サーヴァントを読み込み中...</p>
        ) : loadError ? (
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
        ) : sortedUserServants.length === 0 ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-neutral-500">まだ手持ちに登録されたサーヴァントはいません。</p>
            <Link
              href="/servants"
              className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              サーヴァント一覧から登録する
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortedUserServants.map((userServant) => (
              <MyServantCard
                key={userServant.id}
                userServant={userServant}
                japaneseName={japaneseNames.get(userServant.servant_id)}
                isRemoving={removingIds.has(userServant.servant_id)}
                onRemove={() => handleRemove(userServant)}
              />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

function MyServantCard({
  userServant,
  japaneseName,
  isRemoving,
  onRemove,
}: {
  userServant: UserServant;
  japaneseName: string | undefined;
  isRemoving: boolean;
  onRemove: () => void;
}) {
  const { servant } = userServant;

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
      <div className="flex items-start gap-3">
        <Link href={`/servants/${servant.id}`} className="shrink-0">
          <Image
            src={servant.face_url}
            alt={japaneseName ?? servant.name}
            width={80}
            height={80}
            className="rounded-md"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{japaneseName ?? servant.name}</p>
          {japaneseName && <p className="truncate text-xs text-neutral-500">{servant.name}</p>}
          <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
            {classLabelOf(servant.class_name)}
            <span className="ml-2 text-amber-600">
              {"★".repeat(servant.rarity) || "★0"}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          disabled={isRemoving}
          className="shrink-0 rounded-md border border-red-300 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          {isRemoving ? "解除中..." : "登録解除"}
        </button>
      </div>

      {/* 絆礼装カード */}
      <div className="flex items-center gap-3 rounded-md bg-neutral-50 p-2 dark:bg-neutral-900">
        {servant.bond_ce_image_url ? (
          <Image
            src={servant.bond_ce_image_url}
            alt={servant.bond_ce_name ?? "絆礼装"}
            // Atlas AcademyのEquipFacesは150x68の横長画像
            width={150}
            height={68}
            className="h-auto w-[120px] shrink-0 rounded"
          />
        ) : (
          <div className="flex h-[54px] w-[120px] shrink-0 items-center justify-center rounded bg-neutral-200 text-xs text-neutral-500 dark:bg-neutral-800">
            No Image
          </div>
        )}
        <div className="min-w-0">
          <p className="text-[11px] text-neutral-500">絆礼装</p>
          <p className="text-sm font-medium">{servant.bond_ce_name ?? "なし"}</p>
        </div>
      </div>
    </li>
  );
}
