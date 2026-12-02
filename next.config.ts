import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // album covers for the music section; lib/music/lastfm.ts drops any cover from another host
    remotePatterns: [{ protocol: "https", hostname: "lastfm.freetls.fastly.net", pathname: "/i/u/**" }],
  },
};

export default nextConfig;
