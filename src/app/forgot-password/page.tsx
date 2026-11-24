"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ApiError, authApi } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setGeneralError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const result = await authApi.forgotPassword(email);
      setSuccessMessage(result.message);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors ?? {});
        if (!error.errors) setGeneralError(error.message);
      } else {
        setGeneralError("送信に失敗しました。時間をおいて再度お試しください。");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <div>
        <h1 className="text-2xl font-bold">パスワードリセット</h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          登録済みのメールアドレスを入力してください。パスワード再設定用のリンクを送信します。
        </p>
      </div>

      {successMessage ? (
        <p className="text-sm text-green-700 dark:text-green-400">{successMessage}</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="email" className="text-sm font-medium">
              メールアドレス
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            {errors.email?.map((message) => (
              <p key={message} className="text-xs text-red-600">
                {message}
              </p>
            ))}
          </div>

          {generalError && <p className="text-sm text-red-600">{generalError}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            {isSubmitting ? "送信中..." : "送信する"}
          </button>
        </form>
      )}

      <p className="text-center text-sm text-neutral-600 dark:text-neutral-300">
        <Link href="/login" className="font-medium underline">
          ログインに戻る
        </Link>
      </p>
    </main>
  );
}
