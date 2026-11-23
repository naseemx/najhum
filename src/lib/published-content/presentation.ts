import { parseDocument } from 'htmlparser2';
import { findAll } from 'domutils';
import { isTag } from 'domhandler';
import render from 'dom-serializer';

const classes = (value = '') => value.split(/\s+/);

export function preparePublishedHtml(html: string) {
 if (!/\b(?:hero-img|fetchpriority|rv)\b/i.test(html)) return html;

 const document = parseDocument(html);
 const elements = findAll(isTag, document.children);
 let changed = false;

 // Imported hero reveal styles can hide the main heading while scripts load.
 const heading = elements.find(element => element.name === 'h1');
 if (heading && classes(heading.attribs.class).includes('rv')) {
  heading.attribs.class = classes(heading.attribs.class).filter(name => name !== 'rv').join(' ');
  changed = true;
 }

 const images = elements.filter(element => element.name === 'img');
 const hero = images.find(image => image.attribs.fetchpriority === 'high')
  ?? images.find(image => classes(image.attribs.class).includes('hero-img'));
 if (hero?.attribs.src) {
  hero.attribs.fetchpriority = 'high';
  hero.attribs.loading = 'eager';
  changed = true;
 }

 return changed ? render(document, {encodeEntities:'utf8'}) : html;
}
