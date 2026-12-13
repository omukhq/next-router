import { sleep } from '@/lib/sleep';

export default async function VerySlow() {
  await sleep(17_000);
  return <h1>Very slow page</h1>;
}
