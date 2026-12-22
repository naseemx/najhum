import Listing, { generateMetadata as metadata } from './listing';

export const revalidate = 21600;
export function generateMetadata() {
  return metadata({ searchParams: Promise.resolve({}) });
}

export default function Page() {
  return <Listing searchParams={Promise.resolve({})} />;
}
