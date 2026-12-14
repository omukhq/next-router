'use client';

import * as nav from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  checkSearchSchema,
  parseSearchParams,
  type SchemaOutput,
  type StandardSchemaV1,
  searchText,
} from './search-params';

const checked = new WeakSet<StandardSchemaV1>();

const dev = process.env.NODE_ENV !== 'production';

/**
 * The search part as an object. No schema: each key's last value, as text.
 * A schema (any Standard Schema): its typed output, by parseSearchParams's
 * rules. The same object while the address and the schema stay the same.
 * Define the schema outside the component. With Cache Components, the
 * caller needs a <Suspense> above it (as Next's own hook does).
 */
export function useSearchParams(): Readonly<Record<string, string>>;
export function useSearchParams<Schema extends StandardSchemaV1>(
  schema: Schema,
): SchemaOutput<Schema>;
export function useSearchParams(schema?: StandardSchemaV1): unknown {
  const params = nav.useSearchParams();
  const [firstSchema] = useState(schema);
  if (dev && firstSchema !== schema) {
    console.warn(
      '@omuk/next-router: useSearchParams got a new schema. Define the schema outside the component, so it stays the same.',
    );
  }
  if (dev && schema && !checked.has(schema)) {
    checked.add(schema);
    checkSearchSchema(schema);
  }
  const text = params.toString();
  return useMemo(() => {
    const source = new URLSearchParams(text);
    return schema ? parseSearchParams(schema, source) : searchText(source);
  }, [text, schema]);
}
