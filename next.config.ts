import type { NextConfig } from "next";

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
};

export default nextConfig;
