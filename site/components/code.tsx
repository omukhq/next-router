import { COPY_BUTTON } from '@/lib/copy-code';
import { highlight } from '@/lib/highlight';

/** A block of TypeScript, highlighted on the server, with a copy button. */
export function Code({ children }: { children: string }) {
  return (
    <figure
      className="code"
      // Our own highlighter's output (the code is escaped first) and the
      // copy button's fixed HTML, the same as in the docs pages.
      // biome-ignore lint/security/noDangerouslySetInnerHtml: escaped by highlight()
      dangerouslySetInnerHTML={{
        __html: `<pre><code>${highlight(children.trim())}</code></pre>${COPY_BUTTON}`,
      }}
    />
  );
}
