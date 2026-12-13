// The search part's rules, the same on the server and in the browser: a
// repeated key, an empty value, a bad key (dropped, the default applies), a
// rule on the whole object, and a schema that refuses an empty address. A
// wrong rule opens an error page for a hand-edited link.

import { expect, test } from 'bun:test';
import {
  checkSearchSchema,
  parseSearchParams,
  type StandardIssue,
  type StandardSchemaV1,
  searchInput,
  searchText,
} from './search-params';

type Page = { page: number; tag?: string | string[] };

/** A small Standard Schema by hand: `page` a positive whole number (default 1). */
function pageSchema(
  rule?: (value: Page) => StandardIssue | null,
): StandardSchemaV1<unknown, Page> {
  return {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate(value) {
        if (typeof value !== 'object' || value === null) {
          return { issues: [{ message: 'Not an object.' }] };
        }
        const raw = Reflect.get(value, 'page');
        const tag = Reflect.get(value, 'tag');
        const page = raw === undefined ? 1 : Number(raw);
        if (!Number.isInteger(page) || page < 1) {
          return {
            issues: [{ message: 'Bad page.', path: [{ key: 'page' }] }],
          };
        }
        const out: Page = { page, ...(tag === undefined ? {} : { tag }) };
        const issue = rule?.(out);
        return issue ? { issues: [issue] } : { value: out };
      },
    },
  };
}

test('the input: a repeated key gives an array, an empty value is left out', () => {
  expect(searchInput(new URLSearchParams('tag=a&tag=b&q=&page=2'))).toEqual({
    tag: ['a', 'b'],
    page: '2',
  });
  // Next's server searchParams: the same shape.
  expect(
    searchInput({ tag: ['a', 'b'], q: '', page: '2', x: undefined }),
  ).toEqual({ tag: ['a', 'b'], page: '2' });
});

test('with no schema: each key gives its last value', () => {
  expect(searchText(new URLSearchParams('tag=a&tag=b&q='))).toEqual({
    tag: 'b',
  });
});

test('a schema gives typed values', () => {
  expect(
    parseSearchParams(pageSchema(), new URLSearchParams('page=3&tag=a&tag=b')),
  ).toEqual({ page: 3, tag: ['a', 'b'] });
});

test('a bad key is dropped, and its default applies; the rest stays', () => {
  expect(
    parseSearchParams(pageSchema(), new URLSearchParams('page=abc&tag=x')),
  ).toEqual({ page: 1, tag: 'x' });
});

test('a rule on the whole object that still fails gives the value for {}', () => {
  const schema = pageSchema((value) =>
    value.tag === 'x' && value.page > 1
      ? { message: 'No x past page 1.' }
      : null,
  );
  expect(
    parseSearchParams(schema, new URLSearchParams('page=2&tag=x')),
  ).toEqual({ page: 1 });
});

test('a schema that refuses {} throws, also in the one-time check', () => {
  const schema = pageSchema((value) =>
    value.tag === undefined ? { message: 'A tag is needed.' } : null,
  );
  expect(() => checkSearchSchema(schema)).toThrow('{}');
  expect(() => parseSearchParams(schema, new URLSearchParams(''))).toThrow(
    'A tag is needed.',
  );
  expect(() => checkSearchSchema(pageSchema())).not.toThrow();
});

test('an async schema is refused', () => {
  const schema: StandardSchemaV1<unknown, Page> = {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate: async () => ({ value: { page: 1 } }),
    },
  };
  expect(() => parseSearchParams(schema, new URLSearchParams(''))).toThrow(
    'promise',
  );
});
