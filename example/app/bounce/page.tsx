import { redirect } from 'next/navigation';
import { sleep } from '../sleep';

/** Sends the visitor back to /moves: a redirect back to the same path. */
export default async function Bounce() {
  await sleep(800);
  redirect('/moves');
}
