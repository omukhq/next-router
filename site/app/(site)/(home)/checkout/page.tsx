import { Platform } from '@/components/platform';
import { sleep } from '@/lib/sleep';

export const metadata = { title: 'Checkout' };

/** A slow page with a loading.tsx: the move ends at the skeleton. */
export default async function Checkout() {
  await sleep(1200);
  return (
    <Platform name="Checkout">
      This page has a <code>loading.tsx</code>. The move ended when its skeleton
      showed, the moment the person saw a new page; the content came 1.2 s
      later.
    </Platform>
  );
}
