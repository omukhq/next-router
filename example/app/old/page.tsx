import { redirect } from 'next/navigation';
import { sleep } from '../sleep';

/** An old address: the server sends it to /products. */
export default async function Old() {
  await sleep(500);
  redirect('/products');
}
