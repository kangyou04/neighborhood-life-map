export function siteUrl() {
  if(process.env.NODE_ENV==='production'&&process.env.VERCEL_ENV!=='preview'&&process.env.VERCEL_ENV!=='development'&&!process.env.SITE_URL)throw new Error('Production requires SITE_URL');
  const value=process.env.SITE_URL||(process.env.VERCEL_URL?`https://${process.env.VERCEL_URL}`:'http://127.0.0.1:3000');
  try {
    const url=new URL(value);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw new Error();
    return url.origin;
  }catch{throw new Error('SITE_URL must be an HTTP(S) origin without credentials or a path');}
}
export function publicIndexing() {
  const url=new URL(siteUrl());
  return process.env.INDEXING_ENABLED!=='false'&&process.env.NODE_ENV==='production'&&process.env.VERCEL_ENV!=='preview'&&process.env.VERCEL_ENV!=='development'&&url.protocol==='https:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname);
}
