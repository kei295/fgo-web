"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useState, type FormEvent } from "react";
import { AppHeader } from "@/components/app-header";
import { useRequireAuth } from "@/hooks/use-require-auth";
import {
  ApiError,
  userServantsApi,
  type GrowthStatusInput,
  type UserServant,
} from "@/lib/api";
import {
  attributeLabelOf,
  classLabelOf,
  fetchServantDetail,
  type NoblePhantasmCard,
  type ServantDetail,
} from "@/lib/atlas";

const STAGE_LABELS: Record<number, string> = {
  1: "第1段階",
  2: "第2段階",
  3: "第3段階",
  4: "最終再臨",
};

const CARD_STYLES: Record<NoblePhantasmCard, string> = {
  Arts: "bg-blue-600 text-white",
  Buster: "bg-red-600 text-white",
  Quick: "bg-green-600 text-white",
};

export default function ServantDetailPage({ params }: PageProps<"/servants/[id]">) {
  const { id } = use(params);
  const { user, isLoading } = useRequireAuth();

  // undefined: 読み込み中 / null: 存在しないサーヴァント
  const [servant, setServant] = useState<ServantDetail | null | undefined>(undefined);
  const [userServant, setUserServant] = useState<UserServant | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // nullの間は第1段階の立ち絵を表示する
  const [selectedStage, setSelectedStage] = useState<number | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let ignore = false;

    async function load() {
      try {
        const [detail, owned] = await Promise.all([
          fetchServantDetail(id),
          userServantsApi.list(),
        ]);
        if (ignore) return;
        setServant(detail);
        setUserServant(owned.find((us) => String(us.servant_id) === id) ?? null);
        setLoadError(null);
      } catch {
        if (!ignore) setLoadError("サーヴァント詳細の読み込みに失敗しました。再読み込みしてください。");
      }
    }

    load();

    return () => {
      ignore = true;
    };
  }, [user, id]);

  async function handleRegister(servantId: number) {
    setActionError(null);
    setIsRegistering(true);
    try {
      setUserServant(await userServantsApi.add(servantId));
    } catch (error) {
      if (error instanceof ApiError) {
        setActionError(error.errors?.servant_id?.[0] ?? error.message);
      } else {
        setActionError("登録に失敗しました。時間をおいて再度お試しください。");
      }
    } finally {
      setIsRegistering(false);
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
        <Link
          href="/servants"
          className="self-start text-sm text-neutral-600 hover:underline dark:text-neutral-300"
        >
          ← サーヴァント一覧へ戻る
        </Link>

        {loadError ? (
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
        ) : servant === undefined ? (
          <p className="text-sm text-neutral-500">サーヴァントを読み込み中...</p>
        ) : servant === null ? (
          <p className="text-sm text-neutral-500">サーヴァントが見つかりません。</p>
        ) : (
          <ServantDetailView
            servant={servant}
            userServant={userServant}
            stage={selectedStage ?? 1}
            onSelectStage={setSelectedStage}
            onUserServantUpdated={setUserServant}
            isRegistering={isRegistering}
            actionError={actionError}
            onRegister={() => handleRegister(servant.id)}
          />
        )}
      </main>
    </>
  );
}

function ServantDetailView({
  servant,
  userServant,
  stage,
  onSelectStage,
  onUserServantUpdated,
  isRegistering,
  actionError,
  onRegister,
}: {
  servant: ServantDetail;
  userServant: UserServant | null;
  stage: number;
  onSelectStage: (stage: number) => void;
  onUserServantUpdated: (userServant: UserServant) => void;
  isRegistering: boolean;
  actionError: string | null;
  onRegister: () => void;
}) {
  const image =
    servant.ascensionImages.find((img) => img.stage === stage) ?? servant.ascensionImages[0];
  const { noblePhantasm: np, bondCraftEssence: ce } = servant;

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {/* 霊基再臨イラスト */}
      <section aria-label="霊基再臨イラスト" className="flex flex-col gap-3">
        {image && (
          <Image
            key={image.url}
            src={image.url}
            alt={`${servant.originalName}（${STAGE_LABELS[image.stage] ?? ""}）`}
            width={512}
            height={724}
            priority
            className="mx-auto h-auto w-full max-w-[400px] rounded-lg"
          />
        )}
        <div role="tablist" aria-label="霊基再臨段階" className="flex flex-wrap justify-center gap-2">
          {servant.ascensionImages.map((img) => (
            <button
              key={img.stage}
              type="button"
              role="tab"
              aria-selected={img.stage === image?.stage}
              onClick={() => onSelectStage(img.stage)}
              className={`rounded-full border px-3 py-1 text-sm ${
                img.stage === image?.stage
                  ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900"
                  : "border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
              }`}
            >
              {STAGE_LABELS[img.stage] ?? `第${img.stage}段階`}
            </button>
          ))}
        </div>
      </section>

      <div className="flex min-w-0 flex-col gap-6">
        <div>
          <p className="text-xs text-neutral-500">No.{servant.collectionNo}</p>
          <h1 className="text-2xl font-bold">{servant.originalName}</h1>
          <p className="text-sm text-neutral-500">{servant.name}</p>
        </div>

        <dl className="grid grid-cols-3 gap-3 text-center">
          <InfoItem label="クラス" value={classLabelOf(servant.className)} />
          <InfoItem label="属性" value={attributeLabelOf(servant.attribute)} />
          <InfoItem
            label="レアリティ"
            value={
              <span className="text-amber-600">{"★".repeat(servant.rarity) || "★0"}</span>
            }
          />
        </dl>

        {/* 宝具 */}
        <section>
          <h2 className="mb-2 text-lg font-bold">宝具</h2>
          {np ? (
            <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
              <p className="text-xs text-neutral-500">{np.ruby}</p>
              <p className="text-lg font-semibold">{np.originalName}</p>
              <p className="text-xs text-neutral-500">{np.name}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                {np.card && (
                  <span className={`rounded px-2 py-0.5 font-bold ${CARD_STYLES[np.card]}`}>
                    {np.card}
                  </span>
                )}
                <span className="text-neutral-600 dark:text-neutral-300">ランク {np.rank}</span>
                <span className="text-neutral-600 dark:text-neutral-300">{np.type}</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-neutral-500">宝具情報がありません。</p>
          )}
        </section>

        {/* 育成状況 */}
        <section>
          <h2 className="mb-2 text-lg font-bold">育成状況</h2>
          {userServant ? (
            <GrowthStatus userServant={userServant} onUpdated={onUserServantUpdated} />
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-neutral-300 p-4 dark:border-neutral-700">
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                未所持のサーヴァントです。手持ちに登録すると育成状況が表示されます。
              </p>
              <button
                type="button"
                onClick={onRegister}
                disabled={isRegistering}
                className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                {isRegistering ? "登録中..." : "手持ちに登録"}
              </button>
            </div>
          )}
          {actionError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {actionError}
            </p>
          )}
        </section>

        {/* 絆礼装 */}
        <section>
          <h2 className="mb-2 text-lg font-bold">絆礼装</h2>
          {ce ? (
            <div className="flex items-start gap-4">
              {ce.imageUrl && (
                <Image
                  src={ce.imageUrl}
                  alt={ce.originalName}
                  // Atlas AcademyのCharaGraph（礼装カード）は512x875
                  width={512}
                  height={875}
                  className="h-auto w-[140px] shrink-0 rounded-md"
                />
              )}
              <div className="min-w-0">
                <p className="font-semibold">{ce.originalName}</p>
                <p className="text-xs text-neutral-500">{ce.name}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-neutral-500">絆礼装の情報がありません。</p>
          )}
        </section>
      </div>
    </div>
  );
}

const GROWTH_FIELDS = [
  { key: "level", label: "レベル", min: 1, max: 120 },
  { key: "np_level", label: "宝具レベル", min: 1, max: 5 },
  { key: "bond_level", label: "絆レベル", min: 0, max: 16 },
  { key: "skill_1", label: "スキル1", min: 1, max: 10 },
  { key: "skill_2", label: "スキル2", min: 1, max: 10 },
  { key: "skill_3", label: "スキル3", min: 1, max: 10 },
] as const;

type GrowthFieldKey = (typeof GROWTH_FIELDS)[number]["key"];

/** 育成状況の表示・編集（所持サーヴァントのみ。霊基再臨は対象外） */
function GrowthStatus({
  userServant,
  onUpdated,
}: {
  userServant: UserServant;
  onUpdated: (userServant: UserServant) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  // 入力途中の空欄を許すため文字列で保持する
  const [form, setForm] = useState<Record<GrowthFieldKey, string>>(() => toForm(userServant));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function startEditing() {
    setForm(toForm(userServant));
    setErrors({});
    setGeneralError(null);
    setIsEditing(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setGeneralError(null);
    setIsSaving(true);

    const input: GrowthStatusInput = {};
    for (const field of GROWTH_FIELDS) {
      input[field.key] = Number(form[field.key]);
    }

    try {
      onUpdated(await userServantsApi.update(userServant.servant_id, input));
      setIsEditing(false);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors ?? {});
        if (!error.errors) setGeneralError(error.message);
      } else {
        setGeneralError("保存に失敗しました。時間をおいて再度お試しください。");
      }
    } finally {
      setIsSaving(false);
    }
  }

  if (!isEditing) {
    return (
      <>
        <dl className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
          <InfoItem label="レベル" value={userServant.level} />
          <InfoItem label="宝具レベル" value={userServant.np_level} />
          <InfoItem label="絆レベル" value={userServant.bond_level} />
          <InfoItem
            label="スキル"
            value={`${userServant.skill_1} / ${userServant.skill_2} / ${userServant.skill_3}`}
          />
        </dl>
        <button
          type="button"
          onClick={startEditing}
          className="mt-3 rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          育成状況を編集
        </button>
      </>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800"
    >
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {GROWTH_FIELDS.map((field) => (
          <div key={field.key} className="flex flex-col gap-1">
            <label htmlFor={`growth-${field.key}`} className="text-sm font-medium">
              {field.label}
              <span className="ml-1 text-xs font-normal text-neutral-500">
                （{field.min}〜{field.max}）
              </span>
            </label>
            <input
              id={`growth-${field.key}`}
              name={field.key}
              type="number"
              inputMode="numeric"
              required
              min={field.min}
              max={field.max}
              step={1}
              value={form[field.key]}
              onChange={(e) => setForm((current) => ({ ...current, [field.key]: e.target.value }))}
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            {errors[field.key]?.map((message) => (
              <p key={message} className="text-xs text-red-600">
                {message}
              </p>
            ))}
          </div>
        ))}
      </div>

      {generalError && (
        <p role="alert" className="text-sm text-red-600">
          {generalError}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {isSaving ? "保存中..." : "保存"}
        </button>
        <button
          type="button"
          onClick={() => setIsEditing(false)}
          disabled={isSaving}
          className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          キャンセル
        </button>
      </div>
    </form>
  );
}

function toForm(userServant: UserServant): Record<GrowthFieldKey, string> {
  return {
    level: String(userServant.level),
    np_level: String(userServant.np_level),
    bond_level: String(userServant.bond_level),
    skill_1: String(userServant.skill_1),
    skill_2: String(userServant.skill_2),
    skill_3: String(userServant.skill_3),
  };
}

function InfoItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-neutral-50 px-2 py-2 dark:bg-neutral-900">
      <dt className="text-[11px] text-neutral-500">{label}</dt>
      <dd className="text-sm font-semibold">{value}</dd>
    </div>
  );
}
