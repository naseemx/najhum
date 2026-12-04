import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import SiteLink from './SiteLink';

vi.mock('next/link', () => ({
  default: ({ href, prefetch, children }: { href: string; prefetch: boolean; children: React.ReactNode }) =>
    <a href={href} data-prefetch={String(prefetch)}>{children}</a>,
}));

it('renders a crawlable link with Next.js route prefetch disabled', () => {
  const html = renderToStaticMarkup(<SiteLink href="/blogs?page=2">Next articles</SiteLink>);
  expect(html).toBe('<a href="/blogs?page=2" data-prefetch="false">Next articles</a>');
});
