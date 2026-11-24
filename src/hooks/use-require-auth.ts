"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";

/**
 * 未ログイン時に /login へリダイレクトするルートガード。
 *
 * SanctumのCookieはLaravel側のドメインに対して発行されるため、
 * Next.jsのサーバー（proxy等）からは認証状態を読めない。
 * そのため認証チェックはクライアント側（ブラウザからfgo-apiへのfetch）で行う。
 */
export function useRequireAuth() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  return { user, isLoading };
}
