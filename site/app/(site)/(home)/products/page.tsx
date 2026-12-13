import { Platform } from '@/components/platform';
import { sleep } from '@/lib/sleep';

export const metadata = { title: 'Products' };

/** A slow server page: the server takes 1.4 s to make it. */
export default async function Products() {
  await sleep(1400);
  return (
    <Platform name="Products">
      The server took 1.4 s to make this page. The bar ran until React committed
      it, and <code>routeChangeComplete</code> came then, not when the click
      happened.
    </Platform>
  );
}
