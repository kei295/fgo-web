// Laravel Sanctum（SPA/Cookieベース認証）用のAPIクライアント。
//
// ブラウザから同一オリジンの `/backend/*` を呼び、next.config.ts のrewriteで
// fgo-api（API_PROXY_TARGET）へ中継する。フロントとAPIが別ドメインでも、
// ブラウザからはSanctumのセッションCookie・XSRF-TOKEN Cookieが「このサイトのCookie」に見えるため、
// サードパーティCookieの制限を受けず、XSRF-TOKENもdocument.cookieから読める。
// Route Handlers / Server Actions を経由するとブラウザのCookieをそのまま渡せないため、
// 呼び出し自体はクライアント側で行う。

const API_URL = "/backend";

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export type User = {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
};

/** fgo-apiの `servants` テーブル（Atlas Academyのマスターデータキャッシュ） */
export type Servant = {
  id: number;
  collection_no: number;
  name: string;
  class_name: string;
  rarity: number;
  attribute: string;
  np_name: string | null;
  np_type: string | null;
  bond_ce_id: number | null;
  bond_ce_name: string | null;
  face_url: string;
  ascension_image_urls: string[];
  bond_ce_image_url: string | null;
};

/** fgo-apiの `user_servants` テーブル（ユーザーの所持・育成状況） */
export type UserServant = {
  id: number;
  user_id: number;
  servant_id: number;
  level: number;
  skill_1: number;
  skill_2: number;
  skill_3: number;
  bond_level: number;
  np_level: number;
  ascension: number;
  created_at: string;
  updated_at: string;
  servant: Servant;
};

/** 育成状況の編集項目 */
export type GrowthStatusInput = Partial<
  Pick<UserServant, "level" | "skill_1" | "skill_2" | "skill_3" | "np_level" | "bond_level">
>;

function readCookie(name: string): string | null {
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));

  if (!match) return null;

  return decodeURIComponent(match.substring(name.length + 1));
}

/** Sanctumの `sanctum/csrf-cookie` を取得し、XSRF-TOKEN Cookieを発行させる。 */
async function ensureCsrfCookie(): Promise<void> {
  await fetch(`${API_URL}/sanctum/csrf-cookie`, {
    credentials: "include",
  });
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const isMutating = method !== "GET" && method !== "HEAD";

  // state変更を伴うリクエストの前にCSRF Cookieを確実に取得しておく
  if (isMutating) {
    await ensureCsrfCookie();
  }

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (isMutating) {
    const xsrfToken = readCookie("XSRF-TOKEN");
    if (xsrfToken) {
      headers.set("X-XSRF-TOKEN", xsrfToken);
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = response.headers.get("content-type")?.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.message ?? "リクエストに失敗しました。",
      data?.errors,
    );
  }

  return data as T;
}

export const authApi = {
  async getUser(): Promise<User | null> {
    try {
      return await apiFetch<User>("/api/user");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return null;
      }
      throw error;
    }
  },

  register(input: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
  }): Promise<User> {
    return apiFetch<User>("/api/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  login(input: { email: string; password: string }): Promise<User> {
    return apiFetch<User>("/api/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  logout(): Promise<void> {
    return apiFetch<void>("/api/logout", { method: "POST" });
  },

  forgotPassword(email: string): Promise<{ message: string }> {
    return apiFetch<{ message: string }>("/api/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(input: {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
  }): Promise<{ message: string }> {
    return apiFetch<{ message: string }>("/api/reset-password", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

export const userServantsApi = {
  list(): Promise<UserServant[]> {
    return apiFetch<UserServant[]>("/api/servants");
  },

  add(servantId: number): Promise<UserServant> {
    return apiFetch<UserServant>("/api/servants", {
      method: "POST",
      body: JSON.stringify({ servant_id: servantId }),
    });
  },

  /** 育成状況を部分更新する（霊基再臨は編集対象外） */
  update(servantId: number, input: GrowthStatusInput): Promise<UserServant> {
    return apiFetch<UserServant>(`/api/servants/${servantId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  remove(servantId: number): Promise<void> {
    return apiFetch<void>(`/api/servants/${servantId}`, { method: "DELETE" });
  },
};
