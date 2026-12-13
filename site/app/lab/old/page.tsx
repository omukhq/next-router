import { redirect } from 'next/navigation';
import { sleep } from '@/lib/sleep';

/** An old address: the server sends it to /lab/products. */
export default async function Old() {
  await sleep(500);
  redirect('/lab/products');
}
