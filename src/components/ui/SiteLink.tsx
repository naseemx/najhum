import Link from 'next/link';
import type { ComponentProps } from 'react';

/** Public content links navigate normally and fetch their routes on demand. */
export default function SiteLink(props: Omit<ComponentProps<typeof Link>, 'prefetch'>) {
  return <Link {...props} prefetch={false} />;
}
