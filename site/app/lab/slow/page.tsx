import { sleep } from '@/lib/sleep';

export default async function Slow() {
  await sleep(1500);
  return <h1>Slow page</h1>;
}
