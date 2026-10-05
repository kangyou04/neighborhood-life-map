"use client";
import {useLanguage} from "@/components/language";
export default function Loading(){const {language}=useLanguage();const label={ko:"시설 정보를 불러오는 중…",en:"Loading facilities…",ja:"施設情報を読み込み中…","zh-CN":"正在加载设施信息…"}[language];return <div className="page-shell" role="status" aria-live="polite"><p>{label}</p></div>;}
