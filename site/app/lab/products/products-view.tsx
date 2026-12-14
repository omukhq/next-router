'use client';

import {
  type MoveResult,
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from '@omuk/next-router';
import { useState } from 'react';
import { ProductSearch } from './search';

export function ProductsView() {
  const router = useRouter();
  const typed = useSearchParams(ProductSearch);
  const plain = useSearchParams();
  const pathname = usePathname();
  const params = useParams();
  const [result, setResult] = useState('');

  async function show(label: string, move: Promise<MoveResult>) {
    const text = `${label}: ${await move}`;
    Object.assign(window, { lastResult: text });
    setResult(text);
  }

  return (
    <>
      <p>
        Browser (schema): <output id="typed">{JSON.stringify(typed)}</output>
      </p>
      <p>
        Browser (plain): <output id="plain">{JSON.stringify(plain)}</output>
      </p>
      <p>
        usePathname: <output id="pathname">{pathname}</output>, useParams:{' '}
        <output id="params">{JSON.stringify(params)}</output>
      </p>
      <p>
        Result: <output id="result">{result}</output>
      </p>
      <button
        type="button"
        onClick={() =>
          show('next page', router.setParams({ page: typed.page + 1 }))
        }
      >
        Next page
      </button>
      <button
        type="button"
        onClick={() =>
          show('sort by price', router.setParams({ sort: 'price', page: null }))
        }
      >
        Sort by price (page removed)
      </button>
      <button
        type="button"
        onClick={() => {
          void router.setParams({ q: 'cat' });
          void show('two in a row', router.setParams({ tag: 'red' }));
        }}
      >
        Two setParams in a row (q=cat, tag=red)
      </button>
      <button
        type="button"
        onClick={() =>
          show('push entry', router.setParams({ page: 9 }, { push: true }))
        }
      >
        setParams page=9 with a history entry
      </button>
      <button
        type="button"
        onClick={() => {
          void router.push('/lab/slow');
          void show('setParams while leaving', router.setParams({ page: 5 }));
        }}
      >
        push /lab/slow, then setParams (gives cancelled)
      </button>
      <button
        type="button"
        onClick={() =>
          show(
            'clear',
            router.setParams({ page: null, sort: null, q: null, tag: null }),
          )
        }
      >
        Clear all
      </button>
    </>
  );
}
