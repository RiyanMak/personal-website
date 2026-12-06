import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // album covers for the music section; lib/music/lastfm.ts drops any cover from another host
    remotePatterns: [{ protocol: "https", hostname: "lastfm.freetls.fastly.net", pathname: "/i/u/**" }],
  },
  // The old /projects and /skills pages are gone; their links (search results, bookmarks) land on the home page instead.
  async redirects() {
    return ["/projects", "/skills"].map((source) => ({ source, destination: "/", permanent: true }));
  },
};

export default nextConfig;
