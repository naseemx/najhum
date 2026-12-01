import type {PublishedDocument} from '@/lib/published-content/queries';
import {publishedAssetBase,type PublishedKind} from '@/lib/published-content/constants';
import {preparePublishedHtml} from '@/lib/published-content/presentation';
import PublishedRuntime from './PublishedRuntime';

/** Only HTML crosses the server-component boundary; CSS and JS use versioned public URLs. */
export default function PublishedHtml({kind,slug,revisionId,document:page}:{kind:PublishedKind;slug:string;revisionId:string;document:PublishedDocument}){
 const base=publishedAssetBase(kind,slug,revisionId);
 const html = <div dangerouslySetInnerHTML={{__html:preparePublishedHtml(page.html)}}/>;
 return <>
  {page.hasCss&&<link rel="stylesheet" href={`${base}/page.css`} precedence="imported-page"/>}
  {page.scriptCount > 0 ? <PublishedRuntime key={revisionId} scripts={Array.from({ length: page.scriptCount }, (_, index) => `${base}/script-${index}.js`)}>{html}</PublishedRuntime> : <div data-published-content>{html}</div>}
 </>;
}
