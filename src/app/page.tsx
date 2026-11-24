"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";

export default function Home() {
  const { user, isLoading, setUser } = useAuth();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
      setUser(null);
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <div className="max-w-xl space-y-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          FGO 手持ちサーヴァント管理
        </h1>
        <p className="text-base text-neutral-600 dark:text-neutral-300">
          Fate/Grand Order の手持ちサーヴァントを登録して、絆礼装や育成状況を
          一覧で管理できるポートフォリオ用サービスです。
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-neutral-500">読み込み中...</p>
      ) : user ? (
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {user.name} さんでログイン中です。
          </p>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            {isLoggingOut ? "ログアウト中..." : "ログアウト"}
          </button>
        </div>
      ) : (
        <div className="flex gap-4">
          <Link
            href="/login"
            className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            ログイン
          </Link>
          <Link
            href="/register"
            className="rounded-md border border-neutral-300 px-5 py-2.5 text-sm font-semibold hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            新規登録
          </Link>
        </div>
      )}
    </main>
  );
}
