'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { emptyPage, type PageOverrides, type SeoSettings } from '@/lib/site-seo/schema';
import { sitemapSelectionXml } from '@/lib/site-seo/xml';

const panel = 'space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6';
const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary';

type Props = {
  settings: SeoSettings;
  fixedPages: { path: string; label: string; title: string; description: string; heading: string; headingAccent: string }[];
  automaticXml: string;
  automaticCount: number;
};

export default function SeoSettingsForm({ settings, fixedPages, automaticXml, automaticCount }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState(settings);
  const [custom, setCustom] = useState(settings.sitemapPaths !== null);
  const [xml, setXml] = useState(() => settings.sitemapPaths ? sitemapSelectionXml(settings.sitemapPaths) : automaticXml);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  const [pageIndex, setPageIndex] = useState(0);
  const page = fixedPages[pageIndex];
  const overrides = draft.pages[page.path] ?? emptyPage;

  function updatePage(change: Partial<PageOverrides>) {
    setDraft(current => ({
      ...current,
      pages: { ...current.pages, [page.path]: { ...(current.pages[page.path] ?? emptyPage), ...change } },
    }));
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
      router.refresh();
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : 'Could not save SEO settings.', error: true });
    } finally {
      setBusy(false);
    }
  }

  return <main className="mx-auto max-w-4xl space-y-6">
    <header>
      <h1 className="text-2xl font-bold text-slate-900">SEO settings</h1>
      <p className="mt-2 text-sm text-slate-600">Manage the sitemap and the website’s default search and social settings.</p>
    </header>
    <form onSubmit={save}>
      <fieldset disabled={busy} className="min-w-0 space-y-6">
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Sitemap XML</h2>
            <a className="text-sm font-medium text-primary underline" href="/sitemap.xml" target="_blank" rel="noreferrer">Open public sitemap</a>
          </div>
          <label className="block space-y-1 text-sm font-medium">
            <span>Sitemap mode</span>
            <select className={input} value={custom ? 'custom' : 'automatic'} onChange={e => {
              const useCustom = e.target.value === 'custom';
              if (useCustom && !draft.sitemapPaths) setXml(automaticXml);
              setCustom(useCustom);
            }}>
              <option value="automatic">Automatic</option>
              <option value="custom">Custom URL selection</option>
            </select>
          </label>
          <label className="block space-y-1 text-sm font-medium">
            <span>{custom ? 'Edit sitemap URL selection' : `Generated XML · ${automaticCount} ${automaticCount === 1 ? 'URL' : 'URLs'}`}</span>
            <textarea
              className={input + ' font-mono'}
              rows={10}
              spellCheck={false}
              readOnly={!custom}
              required={custom}
              maxLength={2_000_000}
              value={custom ? xml : automaticXml}
              onChange={e => setXml(e.target.value)}
            />
          </label>
          {custom ? <>
            <p className="text-sm text-slate-600">Edit the &lt;loc&gt; URLs to choose which eligible pages appear. Modification dates come from the published pages.</p>
            <button type="button" className="text-sm font-medium text-primary underline" onClick={() => setXml(automaticXml)}>Load automatic XML</button>
          </> : <p className="text-sm text-slate-600">The sitemap updates automatically as eligible pages are published.</p>}
        </section>

        <section className={panel}>
          <h2 className="text-lg font-semibold">Home, About and platform pages</h2>
          <label className="block space-y-1 text-sm font-medium">
            <span>Page</span>
            <select className={input} value={pageIndex} onChange={e => setPageIndex(Number(e.target.value))}>
              {fixedPages.map((item, index) => <option key={item.path} value={index}>{item.label}</option>)}
            </select>
          </label>
          <p className="text-sm text-slate-600">Leave a field blank to use the page default. Both heading fields appear together in the visible H1.</p>
          <label className="block space-y-1 text-sm font-medium">
            <span>SEO title</span>
            <input className={input} placeholder={page.title} value={overrides.title} maxLength={200} onChange={e => updatePage({ title: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            <span>Meta description</span>
            <textarea className={input} placeholder={page.description} value={overrides.description} rows={3} maxLength={300} onChange={e => updatePage({ description: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            <span>Page heading (H1)</span>
            <input className={input} placeholder={page.heading} value={overrides.heading ?? ''} maxLength={200} onChange={e => updatePage({ heading: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            <span>Highlighted heading text</span>
            <input className={input} placeholder={page.headingAccent} value={overrides.headingAccent ?? ''} maxLength={200} onChange={e => updatePage({ headingAccent: e.target.value })} />
          </label>
        </section>

        <section className={panel}>
          <h2 className="text-lg font-semibold">Site defaults</h2>
          <label className="block space-y-1 text-sm font-medium">
            <span>Fallback social image URL</span>
            <input className={input} placeholder={siteConfig.ogImage} value={draft.defaultSocialImage} maxLength={2000} onChange={e => setDraft(current => ({ ...current, defaultSocialImage: e.target.value }))} />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            <span>Google Search Console verification token</span>
            <input className={input} value={draft.googleVerification} maxLength={200} onChange={e => setDraft(current => ({ ...current, googleVerification: e.target.value }))} />
          </label>
        </section>

        <div className="flex flex-wrap items-center gap-4 pb-6">
          <button type="submit" className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save SEO settings'}</button>
          {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-sm text-red-700' : 'text-sm text-green-700'}>{notice.text}</p>}
        </div>
      </fieldset>
    </form>
  </main>;
}
