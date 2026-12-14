import { parseSearchParams } from '@omuk/next-router';
import { Suspense } from 'react';
import { sleep } from '@/lib/sleep';
import { ProductsView } from './products-view';
import { ProductSearch } from './search';

export default async function Products({
  searchParams,
}: PageProps<'/lab/products'>) {
  await sleep(600);
  const search = parseSearchParams(ProductSearch, await searchParams);
  return (
    <>
      <h1>Products</h1>
      <p>
        Server: <output id="server">{JSON.stringify(search)}</output>
      </p>
      <Suspense>
        <ProductsView />
      </Suspense>
    </>
  );
}
