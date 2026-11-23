import type { PublishedSolutionItem } from './menu-data';

let request: Promise<PublishedSolutionItem[]> | undefined;
let expiresAt = 0;

export function loadSolutions() {
 if (!request || Date.now() >= expiresAt) {
  expiresAt = Date.now() + 60_000;
  request = fetch('/api/solutions/published')
   .then(async response => {
    if (!response.ok) throw new Error('Could not load the solutions menu.');
    const data = await response.json();
    return (data.solutions ?? []) as PublishedSolutionItem[];
   })
   .catch(error => {
    request = undefined;
    throw error;
   });
 }
 return request;
}
