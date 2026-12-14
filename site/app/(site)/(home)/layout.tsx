import { Link } from '@omuk/next-router';
import { type ReactNode, Suspense } from 'react';
import { Code } from '@/components/code';
import { Journey } from '@/components/journey';
import { PushDemo } from '@/components/push-demo';
import { SearchDemo } from '@/components/search-demo';
import { VisitDemo } from '@/components/visit-demo';

/** Brotli sizes in KB, each export bundled alone (see the README). */
const SIZES = [
  ['ProgressBar', 2.4],
  ['useRouter', 2.0],
  ['Link', 1.9],
  ['useSearchParams', 0.7],
  ['routerEvents', 0.4],
] as const;

/**
 * The home page. The pages that "Try it" opens are under this layout, so the
 * panel, the log and the demos stay on screen while the page changes.
 */
export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <main className="site">
      <section className="hero" aria-labelledby="hero-title">
        <h1 id="hero-title">Know when the next page is on screen.</h1>
        <p>
          A progress bar, router events and typed search params for the Next.js
          App Router. <code>push</code> waits for the new page and tells you how
          the move ended.
        </p>
        <Journey>{children}</Journey>
      </section>

      <section className="section" aria-labelledby="setup-title">
        <header>
          <h2 id="setup-title">Set up in three steps</h2>
          <p>
            One package for every router part. It ships TypeScript source, so
            Next compiles it with your app.
          </p>
        </header>
        <ol className="steps">
          <li>
            <h3>Install</h3>
            <Code>{`bun add @omuk/next-router

// next.config.ts
transpilePackages: ['@omuk/next-router'],`}</Code>
          </li>
          <li>
            <h3>Put the bar first in body</h3>
            <Code>{`<body>
  <ProgressBar />
  {children}
</body>`}</Code>
            <p>Before the pages, so it sees each new path first.</p>
          </li>
          <li>
            <h3>Pass on Next's report</h3>
            <Code>{`// instrumentation-client.ts
export { onRouterTransitionStart }
  from '@omuk/next-router/instrumentation';`}</Code>
            <p>A page that redirects then ends its move on the target.</p>
          </li>
        </ol>
      </section>

      <section className="section" id="demos" aria-labelledby="demos-title">
        <header>
          <h2 id="demos-title">What it does</h2>
          <p>
            Each part with its code and a live result. The demos open the same
            pages as "Try it", so its events log shows their moves too.
          </p>
        </header>

        <div className="features">
          <article className="feature" aria-labelledby="f-push">
            <header>
              <h3 id="f-push">A move that tells you how it ended</h3>
              <p>
                <code>push</code> and <code>replace</code> wait until React
                commits the new page. The promise never fails.
              </p>
            </header>
            <Code>{`const result = await router.push('/orders');
if (result === 'completed') showToast('Order placed');
// 'completed' | 'cancelled' | 'timedout'`}</Code>
            <PushDemo />
          </article>

          <article className="feature" aria-labelledby="f-events">
            <header>
              <h3 id="f-events">Events for every move, or for one</h3>
              <p>
                The old Pages Router's events are back. Listen for every move in
                plain code, or give one link or one push its own handlers.
              </p>
            </header>
            <Code>{`// analytics.ts: every move
routerEvents.on('routeChangeComplete', (url) =>
  analytics.page(url));

// one link
<Link href="/checkout"
  onRouteChangeStart={() => setLeaving(true)}
  onRouteChangeError={(error) =>
    error.timedOut && showToast('The page is slow.')}>
  Checkout
</Link>`}</Code>
            <section className="try" aria-label="The events">
              <p>
                The log in "Try it" lists these as they come. Each event comes
                after React's commit, so a listener never sees half a page.
              </p>
              <dl>
                <dt>routeChangeStart</dt>
                <dd>(url, {'{ searchOnly }'})</dd>
                <dt>routeChangeComplete</dt>
                <dd>(url, {'{ searchOnly }'})</dd>
                <dt>routeChangeError</dt>
                <dd>(error, url)</dd>
              </dl>
            </section>
          </article>

          <article className="feature" aria-labelledby="f-search">
            <header>
              <h3 id="f-search">Search params as typed values</h3>
              <p>
                Give <code>useSearchParams</code> any Standard Schema (zod,
                valibot, arktype). A bad value is dropped, not an error page.
                The server reads the same rules with{' '}
                <code>parseSearchParams</code>.
              </p>
            </header>
            <Code>{`const ProductSearch = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  sort: z.enum(['newest', 'price']).catch('newest'),
  tag: z.string().optional(),
});

const { page, sort, tag } = useSearchParams(ProductSearch);
router.setParams({ page: page + 1 });`}</Code>
            <Suspense>
              <SearchDemo />
            </Suspense>
          </article>

          <article className="feature" aria-labelledby="f-visit">
            <header>
              <h3 id="f-visit">A page's load, once for each visit</h3>
              <p>
                <code>perVisit</code> starts a load when you arrive and keeps it
                while the page draws again. Open another page and come back, and
                it loads fresh.
              </p>
            </header>
            <Code>{`const visitLoad = perVisit<Order[]>();

function Orders() {
  const orders = use(visitLoad('orders', loadOrders));
  // …
}`}</Code>
            <Suspense>
              <VisitDemo />
            </Suspense>
          </article>
        </div>
      </section>

      <section className="section" aria-labelledby="docs-title">
        <header>
          <h2 id="docs-title">Docs</h2>
          <p>
            Every part, its options, and how it decides that a move is complete.{' '}
            <Link href="/docs">Read the docs</Link>.
          </p>
        </header>
      </section>

      <section className="section" aria-labelledby="size-title">
        <header>
          <h2 id="size-title">Small, and only what you import</h2>
        </header>
        <div className="size">
          <p className="total">
            <strong>3.5 KB</strong>
            <span>
              for everything, brotli. A move costs about 3 µs of CPU and ends 1
              ms after its page shows.
            </span>
          </p>
          <ul>
            {SIZES.map(([name, kb]) => (
              <li key={name}>
                <code>{name}</code>
                <meter min={0} max={3.5} value={kb}>
                  {kb} KB
                </meter>
                <span>{kb.toFixed(1)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
