"use client";
import { Text } from "@/components/language";
import type { SearchInput } from "@/lib/validation";
import { parseSearch } from "@/lib/categories";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./icon";
export function NearbyButton({ radius = 1000, category,input,path="/search" }: { radius?: number; category?: string;input?:SearchInput;path?:"/search"|"/map" }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  function locate() {
    if (!navigator.geolocation) { setMessage("이 브라우저는 위치를 지원하지 않습니다. 지역 검색을 이용하세요."); return; }
    setBusy(true); setMessage("");
    navigator.geolocation.getCurrentPosition(p => {
      const qs = new URLSearchParams({ lat: String(p.coords.latitude), lng: String(p.coords.longitude), radius: String(radius) });
      setBusy(false);const intent=parseSearch(input?.q||"",category);
      if(input?.categories)qs.set("categories",input.categories);else if (category) qs.set("category", category);
      if(input?.free||intent.freeOnly)qs.set("free","1");if(input?.subtype||intent.subtype)qs.set("subtype",input?.subtype||intent.subtype!);if(input?.period||intent.period)qs.set("period",input?.period||intent.period!);
      router.push(`${path}?${qs}`);
    }, () => { setBusy(false); setMessage("위치를 확인할 수 없습니다. 동네나 주소로 검색할 수 있어요."); }, { timeout: 10000, maximumAge: 60000 });
  }
  return <div className="nearby-control"><button className="nearby-button" onClick={locate} disabled={busy}><Icon name="locate" size={18}/><Text>{busy ? "위치 확인 중…" : "내 주변 찾기"}</Text></button>{message && <p role="status"><Text>{message}</Text></p>}</div>;
}
