import type { CSSProperties } from "react";
const paths: Record<string, React.ReactNode> = {
  restroom: <><circle cx="7" cy="4" r="2"/><circle cx="17" cy="4" r="2"/><path d="M4 9h6v6H8v6H6v-6H4V9Zm11 0h4l2 8h-3v4h-2v-4h-3l2-8Z"/></>,
  parking: <><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/></>,
  bike: <><circle cx="5" cy="16" r="4"/><circle cx="19" cy="16" r="4"/><path d="m5 16 5-9 5 9H5m10 0 3-12h-3M8 7h5"/></>,
  train: <><rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 10h14M12 3v7M8 18l-3 4m11-4 3 4M7 21h10"/><circle cx="8.5" cy="14" r=".7"/><circle cx="15.5" cy="14" r=".7"/></>,
  painting: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-6 5 7"/></>,
  theater: <><path d="M3 4h10v6c0 4-5 6-5 6s-5-2-5-6V4Zm10 3h8v7c0 4-5 7-5 7s-5-2-5-5"/><path d="M6 8h1m3 0h1m-5 3c1 2 3 2 4 0m5-1h1m2 0h1m-5 7c1-2 3-2 4 0"/></>,
  pin: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  building: <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-6h4v6M3 21h18"/></>,
  shield: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/></>,
  flame: <path d="M12 2c2 5-3 7-3 10 0 2 2 3 3 1 1-1 1-3 1-4 4 3 6 5 6 8a7 7 0 0 1-14 0c0-4 3-6 4-9 0 3 1 4 1 4"/>,
  cross: <><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 7v10M7 12h10"/></>,
  umbrella: <><path d="M3 12a9 9 0 0 1 18 0H3Zm9-9v16a2 2 0 0 0 4 0"/><path d="M8 12a18 18 0 0 1 4-9 18 18 0 0 1 4 9"/></>,
  snow: <><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3"/></>,
  locate: <><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/></>,
  layers: <><path d="m12 3 10 6-10 6L2 9l10-6Zm-10 11 10 6 10-6M2 18l10 6 10-6"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  phone: <path d="m6 3 4 4-2 3c2 3 3 4 6 6l3-2 4 4-2 3C10 23 1 14 3 5l3-2Z"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/></>,
};
export function Icon({ name, size = 24, style }: { name: string; size?: number; style?: CSSProperties }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>{paths[name] || paths.pin}</svg>;
}
