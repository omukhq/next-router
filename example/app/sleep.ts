import { connection } from 'next/server';

/** A page made for each request that takes `ms`: the bar has time to show. */
export async function sleep(ms: number) {
  await connection();
  await new Promise((resolve) => setTimeout(resolve, ms));
}
