import {publicIndexing,siteUrl} from "./src/lib/site-url";
import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit:'32kb' } },
  serverExternalPackages: ["pg"],
  async redirects() {
    return [{ source: "/", destination: "/map", permanent: false }];
  },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      ...(!publicIndexing()?[{key:"X-Robots-Tag",value:"noindex, nofollow"}]:[]),
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
      ...(siteUrl().startsWith('https://') ? [{key:'Strict-Transport-Security',value:'max-age=31536000'}] : []),
    ] }];
  },
};
export default config;
