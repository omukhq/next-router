'use client';

import { usePathname, useRouter, useSearchParams } from '@omuk/next-router';
import { Fragment } from 'react';
import { z } from 'zod';

const ProductSearch = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  sort: z.enum(['newest', 'price']).catch('newest'),
  tag: z.string().optional(),
});

/** The address's search part, raw and through the schema. */
export function SearchDemo() {
  const router = useRouter();
  const pathname = usePathname();
  const raw = useSearchParams();
  const { page, sort, tag } = useSearchParams(ProductSearch);
  const query = new URLSearchParams(raw).toString();
  /** A raw value the schema did not keep. */
  function dropped(rawValue: string | undefined, kept: string) {
    return rawValue !== undefined && rawValue !== kept ? rawValue : undefined;
  }
  const rows = [
    {
      key: 'page',
      value: String(page),
      dropped: dropped(raw.page, String(page)),
    },
    { key: 'sort', value: `'${sort}'`, dropped: dropped(raw.sort, sort) },
    { key: 'tag', value: tag === undefined ? 'undefined' : `'${tag}'` },
  ];

  return (
    <section className="try" aria-label="Try search params">
      <p>
        Address: <code>{query ? `${pathname}?${query}` : pathname}</code>
      </p>
      <dl>
        {rows.map((row) => (
          <Fragment key={row.key}>
            <dt>{row.key}</dt>
            <dd>
              {row.value}{' '}
              {row.dropped !== undefined && (
                <span className="chip" data-result="cancelled">
                  dropped '{row.dropped}'
                </span>
              )}
            </dd>
          </Fragment>
        ))}
      </dl>
      <menu>
        <li>
          <button
            type="button"
            onClick={() => router.setParams({ page: page + 1 })}
          >
            setParams({'{ page: page + 1 }'})
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => router.setParams({ sort: 'price', tag: 'red' })}
          >
            setParams({"{ sort: 'price', tag: 'red' }"})
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => router.setParams({ page: 'abc', sort: 'oldest' })}
          >
            Try bad values
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() =>
              router.setParams({ page: null, sort: null, tag: null })
            }
          >
            Clear
          </button>
        </li>
      </menu>
    </section>
  );
}
