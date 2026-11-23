import { expect, it } from 'vitest';
import { preparePublishedHtml } from './presentation';

it('prioritizes the hero while preserving later images and reveals', () => {
 const html = '<h1 class="mega rv d1">Heading</h1><img src="/hero.webp" class="hero-img" loading="lazy"><section class="rv"><img src="/detail.webp" loading="lazy"></section>';
 const published = preparePublishedHtml(html);
 expect(published).toContain('class="mega d1"');
 expect(published).toContain('src="/hero.webp" class="hero-img" loading="eager" fetchpriority="high"');
 expect(published).toContain('<section class="rv"><img src="/detail.webp" loading="lazy">');
});
