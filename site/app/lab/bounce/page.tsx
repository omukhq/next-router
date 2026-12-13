import { redirect } from 'next/navigation';
import { sleep } from '@/lib/sleep';

/** Sends the visitor back to /lab/moves: a redirect back to the same path. */
export default async function Bounce() {
  await sleep(800);
  redirect('/lab/moves');
}
