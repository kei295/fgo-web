import type { NextConfig } from "next";

// Laravel API（fgo-api）の実際のURL。ブラウザからは直接呼ばず、下のrewriteで中継する
const API_PROXY_TARGET = process.env.API_PROXY_TARGET ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  images: {
    // サーヴァント画像はAtlas Academyの静的配信サーバーから取得する
    remotePatterns: [
      {
        protocol: "https",
        hostname: "static.atlasacademy.io",
        pathname: "/JP/**",
      },
    ],
    // 元画像が小さいPNGで枚数が多いため、Vercelの画像最適化（変換回数上限あり）は使わない
    unoptimized: true,
  },
  async rewrites() {
    return [
      // ブラウザ → https://<フロント>/backend/* → Laravel API へ中継する。
      // フロントとAPIが別ドメイン（vercel.app / railway.app）でも、ブラウザからは同一サイトに見えるため
      // SanctumのセッションCookie・XSRF-TOKEN Cookieがファーストパーティとして扱われる
      {
        source: "/backend/:path*",
        destination: `${API_PROXY_TARGET}/:path*`,
      },
    ];
  },
};

export default nextConfig;
