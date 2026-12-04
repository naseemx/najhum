import { useState } from 'react';
import { MAX_RELATED_ARTICLES } from '@/lib/solution-import/types';
import styles from './ImportEditor.module.css';

export type ArticleOption = { id: string; title: string };

export default function RelatedArticlePicker({ articles, selected, disabled, onChange }: {
  articles: ArticleOption[] | null;
  selected: string[];
  disabled: boolean;
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const options = articles?.filter(article => !selected.includes(article.id) && article.title.toLowerCase().includes(search));
  return <fieldset disabled={disabled} className={styles.stack}>
    <legend className="font-semibold">Related articles</legend>
    <p className="text-sm text-slate-600">Choose up to {MAX_RELATED_ARTICLES} published articles to show below the solution after publishing.</p>
    {selected.length > 0 && <ul className="space-y-2" aria-label="Selected articles">
      {selected.map((id, index) => {
        const title = articles?.find(article => article.id === id)?.title ?? `Article ${index + 1} (unavailable)`;
        return <li className="flex flex-wrap items-center justify-between gap-2" key={id}>
          <span>{title}</span>
          <button type="button" className={styles.secondary} aria-label={`Remove ${title}`} onClick={() => onChange(selected.filter(item => item !== id))}>Remove</button>
        </li>;
      })}
    </ul>}
    {options === undefined ? <p role="status">The article list is temporarily unavailable.</p> :
      <>
        <label className={styles.field}>Search published articles
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        {options.length > 0 ? <ul className="max-h-52 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3">
          {options.map(article => <li key={article.id}>
            <button type="button" className={styles.secondary} disabled={selected.length >= MAX_RELATED_ARTICLES} onClick={() => onChange([...selected, article.id])}>Add {article.title}</button>
          </li>)}
        </ul> : <p className="text-sm text-slate-600">No available articles match your search.</p>}
      </>}
  </fieldset>;
}
