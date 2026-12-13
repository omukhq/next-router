import { Platform } from '@/components/platform';
import { sleep } from '@/lib/sleep';

export const metadata = { title: 'A late page' };

/** A page that comes after 17 s: the move times out at 15 s. */
export default async function Lost() {
  await sleep(17_000);
  return (
    <Platform name="A late page">
      This page took 17 s. The move gave <code>'timedout'</code> at 15 s; when
      the page came anyway, <code>routeChangeComplete</code> still came.
    </Platform>
  );
}
