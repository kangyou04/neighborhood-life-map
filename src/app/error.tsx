"use client";
import { Text } from "@/components/language";
export default function ErrorPage({reset}:{reset:()=>void}){return <div className="page-shell empty-state"><h1><Text>{"잠시 정보를 불러오지 못했습니다"}</Text></h1><p><Text>{"잠시 후 다시 시도해 주세요."}</Text></p><button className="chip" onClick={reset}><Text>{"다시 시도"}</Text></button></div>;}
