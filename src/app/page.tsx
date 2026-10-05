import MapPage from "./map/page";
export const metadata = { alternates: { canonical: "/" } };
export default async function Home({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  return <MapPage searchParams={searchParams}/>;
}
