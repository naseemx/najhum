'use client';

import { useState, type FormEvent } from 'react';
import { emptyPage, type PageOverrides, type SeoSettings } from '@/lib/site-seo/schema';
import { sitemapSelectionXml } from '@/lib/site-seo/xml';

const panel = 'space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6';
const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary';
const fields = [
  { key: 'title', label: 'SEO title', max: 200 },
  { key: 'description', label: 'Meta description', max: 300, multiline: true },
  { key: 'socialTitle', label: 'Open Graph title', max: 200 },
  { key: 'socialDescription', label: 'Open Graph description', max: 300, multiline: true },
  { key: 'socialImage', label: 'Open Graph image URL', max: 2000 },
  { key: 'socialImageAlt', label: 'Open Graph image description', max: 200 },
  { key: 'canonicalPath', label: 'Canonical page path', max: 220 },
] as const;

export default function SeoSettingsForm({ settings, publicPaths }: { settings: SeoSettings; publicPaths: string[] }) {
  const [draft, setDraft] = useState(settings);
  const [path, setPath] = useState('/');
  const [custom, setCustom] = useState(settings.sitemapPaths !== null);
  const [xml, setXml] = useState(() => sitemapSelectionXml(settings.sitemapPaths ?? publicPaths));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  const paths = [...new Set(['/', ...publicPaths, ...Object.keys(draft.pages)])].sort();
  const page = draft.pages[path] ?? emptyPage;

  function updatePage(change: Partial<PageOverrides>) {
    setDraft(current => ({ ...current, pages: { ...current.pages, [path]: { ...page, ...change } } }));
    setNotice(undefined);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice(undefined);
    try {
      const response = await fetch('/api/admin/seo', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, sitemapXml: custom ? xml : null }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.details?.[0]?.message || result.error || 'Could not save SEO settings.');
      setDraft(result.settings);
      if (result.settings.sitemapPaths) setXml(sitemapSelectionXml(result.settings.sitemapPaths));
      setNotice({ text: 'SEO settings saved.', error: false });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : 'Could not save SEO settings.', error: true });
    } finally {
      setBusy(false);
    }
  }

  return <main className="mx-auto max-w-5xl space-y-6">
    <header>
      <h1 className="text-2xl font-bold text-slate-900">SEO settings</h1>
      <p className="mt-2 text-sm text-slate-600">Manage search listings, social previews and the sitemap.</p>
    </header>
    <form onSubmit={save}>
      <fieldset disabled={busy} className="min-w-0 space-y-6">
        <section className={panel}>
          <h2 className="text-lg font-semibold">Page metadata</h2>
          <label className="block space-y-1 text-sm font-medium">
            <span>Public page</span>
            <select className={input} value={path} onChange={e => setPath(e.target.value)}>
              {paths.map(item => <option key={item} value={item}>{item === '/' ? 'Home (/)' : item}</option>)}
            </select>
          </label>
          <p className="text-sm text-slate-600">Blank fields use the page’s existing settings. Enter a path such as /solutions in the canonical field to point search engines to another page.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(field => <label key={field.key} className="block space-y-1 text-sm font-medium">
              <span>{field.label}</span>
              {'multiline' in field
                ? <textarea className={input} rows={3} maxLength={field.max} value={page[field.key]} onChange={e => updatePage({ [field.key]: e.target.value })} />
                : <input className={input} maxLength={field.max} value={page[field.key]} onChange={e => updatePage({ [field.key]: e.target.value })} />}
            </label>)}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={page.noIndex} onChange={e => updatePage({ noIndex: e.target.checked })} /> Ask search engines to keep this page out of results</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={page.excludeFromSitemap} onChange={e => updatePage({ excludeFromSitemap: e.target.checked })} /> Exclude this page from the sitemap</label>
        </section>

        <section className={panel}>
          <h2 className="text-lg font-semibold">Site defaults</h2>
          <label className="block space-y-1 text-sm font-medium">
            <span>Fallback social image URL</span>
            <input className={input} value={draft.defaultSocialImage} maxLength={2000} onChange={e => setDraft({ ...draft, defaultSocialImage: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            <span>Google Search Console verification token</span>
            <input className={input} value={draft.googleVerification} maxLength={200} onChange={e => setDraft({ ...draft, googleVerification: e.target.value })} />
          </label>
        </section>

        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Sitemap XML</h2>
            <a className="text-sm font-medium text-primary underline" href="/sitemap.xml" target="_blank" rel="noreferrer">Open public sitemap</a>
          </div>
          <label className="block space-y-1 text-sm font-medium">
            <span>Sitemap mode</span>
            <select className={input} value={custom ? 'custom' : 'automatic'} onChange={e => setCustom(e.target.value === 'custom')}>
              <option value="automatic">Automatic</option>
              <option value="custom">Custom URL selection</option>
            </select>
          </label>
          {custom ? <>
            <label className="block space-y-1 text-sm font-medium">
              <span>Sitemap XML</span>
              <textarea required className={input + ' font-mono'} rows={12} spellCheck={false} maxLength={2_000_000} value={xml} onChange={e => setXml(e.target.value)} />
            </label>
            <p className="text-sm text-slate-600">Edit the &lt;loc&gt; URLs to select pages. The site generates the final XML, including modification dates, and only includes eligible public pages.</p>
            <button type="button" className="text-sm font-medium text-primary underline" onClick={() => setXml(sitemapSelectionXml(publicPaths))}>Load automatic URL list into editor</button>
          </> : <p className="text-sm text-slate-600">Eligible pages are added automatically as they are published.</p>}
        </section>
        <div className="flex flex-wrap items-center gap-4 pb-6">
          <button type="submit" className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save SEO settings'}</button>
          {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-sm text-red-700' : 'text-sm text-green-700'}>{notice.text}</p>}
        </div>
      </fieldset>
    </form>
  </main>;
}
