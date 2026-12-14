// The search part of an address as an object, in the browser
// (useSearchParams) and on the server (parseSearchParams): the same rules
// in both places, so both get the same value. No 'use client': a server
// page imports parseSearchParams.
//
// A schema is any Standard Schema (Zod, Valibot, ArkType): the package
// depends on none of them. https://standardschema.dev

/** The Standard Schema interface, the part this file uses (v1). */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown,
    ) => StandardResult<Output> | Promise<StandardResult<Output>>;
    readonly types?: { readonly input: Input; readonly output: Output };
  };
}

export type StandardIssue = {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
};

export type StandardResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<StandardIssue> };

/** What a schema gives. */
export type SchemaOutput<Schema extends StandardSchemaV1> = NonNullable<
  Schema['~standard']['types']
>['output'];

/** The search part as the browser has it, or as Next's server `searchParams` gives it. */
export type SearchSource =
  | URLSearchParams
  | { readonly [key: string]: string | readonly string[] | undefined };

/** A key that shows once gives a string, two or more times an array. */
export type SearchInput = Record<string, string | string[]>;

function entriesOf(source: SearchSource): Array<[string, string]> {
  if (source instanceof URLSearchParams) return [...source];
  const entries: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined) continue;
    if (typeof value === 'string') entries.push([key, value]);
    else for (const item of value) entries.push([key, item]);
  }
  return entries;
}

/** A schema's input: repeated keys as arrays, empty values left out. */
export function searchInput(source: SearchSource): SearchInput {
  const input: SearchInput = {};
  for (const [key, value] of entriesOf(source)) {
    if (value === '') continue;
    const found = input[key];
    if (found === undefined) input[key] = value;
    else if (typeof found === 'string') input[key] = [found, value];
    else found.push(value);
  }
  return input;
}

/** With no schema: each key's last value, empty values left out. */
export function searchText(source: SearchSource): Record<string, string> {
  const text: Record<string, string> = {};
  for (const [key, value] of entriesOf(source)) {
    if (value !== '') text[key] = value;
  }
  return text;
}

function check<Output>(
  schema: StandardSchemaV1<unknown, Output>,
  value: unknown,
): StandardResult<Output> {
  const result = schema['~standard'].validate(value);
  if (result instanceof Promise) {
    throw new TypeError(
      '@omuk/next-router: a search schema must check without a promise (no async rules).',
    );
  }
  return result;
}

/** The top keys that the issues name. */
function badKeys(issues: ReadonlyArray<StandardIssue>): Set<string> {
  const keys = new Set<string>();
  for (const issue of issues) {
    const first = issue.path?.[0];
    const key = typeof first === 'object' ? first.key : first;
    if (typeof key === 'string') keys.add(key);
  }
  return keys;
}

function emptyError(issues: ReadonlyArray<StandardIssue>) {
  return new TypeError(
    `@omuk/next-router: a search schema must accept an address with no search part ({}). ${issues.map((issue) => issue.message).join(' ')}`,
  );
}

/**
 * Throws when the schema refuses `{}`: an address with no search part must
 * open the page. useSearchParams runs it once for each schema in
 * development, so the mistake shows before production.
 */
export function checkSearchSchema(schema: StandardSchemaV1): void {
  const result = check(schema, {});
  if (result.issues) throw emptyError(result.issues);
}

/**
 * The search part, checked by `schema`. A bad key is left out (a schema
 * default then applies), so a hand-edited link still opens the page. If it
 * still fails, the value for `{}`.
 */
export function parseSearchParams<Schema extends StandardSchemaV1>(
  schema: Schema,
  source: SearchSource,
): SchemaOutput<Schema> {
  const input = searchInput(source);
  const first = check(schema, input);
  if (!first.issues) return first.value;
  const bad = badKeys(first.issues);
  if (bad.size > 0) {
    const kept: SearchInput = {};
    for (const [key, value] of Object.entries(input)) {
      if (!bad.has(key)) kept[key] = value;
    }
    const second = check(schema, kept);
    if (!second.issues) return second.value;
  }
  const empty = check(schema, {});
  if (!empty.issues) return empty.value;
  throw emptyError(empty.issues);
}
