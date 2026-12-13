import { redirect } from 'next/navigation';
import { sleep } from '@/lib/sleep';

/** An old address: the server sends it to /products. */
export default async function OldAddress() {
  await sleep(600);
  redirect('/products');
}
