import { useEffect, useState } from 'react';

/* Shared Wikipedia page-image hook (previously duplicated in Sections,
   EarthExplorer and IndiaExplorer). Fetches the article thumbnail via the
   MediaWiki API and aborts the in-flight request when the title changes or
   the component unmounts, instead of merely ignoring stale responses. */
export function wikiPhotoUrl(j: unknown): string | null {
  const pages = (j as { query?: { pages?: Record<string, { thumbnail?: { source?: string } }> } })?.query?.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0];
  return page?.thumbnail?.source ?? null;
}

export function useWikiImage(title: string | null | undefined, size = 900): { url: string | null; loading: boolean } {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!title) { setUrl(null); setLoading(false); return; }
    const ctrl = new AbortController();
    setLoading(true);
    setUrl(null);
    fetch(
      `https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&origin=*&pithumbsize=${size}&titles=${encodeURIComponent(title)}`,
      { signal: ctrl.signal },
    )
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('nf'))))
      .then(j => { setUrl(wikiPhotoUrl(j)); setLoading(false); })
      .catch(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [title, size]);
  return { url, loading };
}
