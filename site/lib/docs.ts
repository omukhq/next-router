// The docs pages, made from the repo's own markdown (README.md and docs/) at
// build time: one source for GitHub, npm and this site.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Marked, type Tokens } from 'marked';
import { COPY_BUTTON } from './copy-code';
import { highlight } from './highlight';

const GITHUB = 'https://github.com/omukhq/next-router/blob/main/';

/** A zero-width space: a place where a line may break, with nothing shown. */
const BREAK_HERE = String.fromCodePoint(0x200b);

export type DocPage = {
  slug: string;
  href: '/docs' | '/docs/progress-bar' | '/docs/api' | '/docs/how-it-works';
  title: string;
};

export const DOC_PAGES: DocPage[] = [
  { slug: '', href: '/docs', title: 'Start' },
  {
    slug: 'progress-bar',
    href: '/docs/progress-bar',
    title: 'The progress bar',
  },
  { slug: 'api', href: '/docs/api', title: 'API reference' },
  { slug: 'how-it-works', href: '/docs/how-it-works', title: 'How it works' },
];

/** README sections that belong on GitHub, not on the site. */
const README_LEFT_OUT = new Set(['Documents', 'Development', 'License']);

/** The repo's folder: the build runs from the repo or from site/. */
function repoRoot() {
  for (const folder of [process.cwd(), join(process.cwd(), '..')]) {
    if (
      existsSync(join(/* turbopackIgnore: true */ folder, 'docs', 'api.md'))
    ) {
      return folder;
    }
  }
  throw new Error(
    "@omuk/next-router site: the repo's docs folder was not found.",
  );
}

/** Build time only: the docs pages are static, so no server reads these. */
function read(file: string) {
  return readFileSync(
    join(/* turbopackIgnore: true */ repoRoot(), file),
    'utf8',
  );
}

/** The README from "Install" on, less the sections for GitHub only. */
function startMarkdown() {
  const readme = read('README.md');
  const sections = readme
    .slice(readme.indexOf('\n## Install'))
    .split(/\n(?=## )/);
  const kept = sections.filter((section) => {
    const title = section.match(/^\n?## (.+)/)?.[1]?.trim() ?? '';
    return !README_LEFT_OUT.has(title);
  });
  return `# Start\n\n${kept.join('\n')}`;
}

function markdownOf(slug: string) {
  if (slug === 'progress-bar') return read('docs/progress-bar.md');
  if (slug === 'api') return read('docs/api.md');
  if (slug === 'how-it-works') return read('docs/how-it-works.md');
  return startMarkdown();
}

/** A heading's id, as GitHub makes it: lower case, no punctuation. */
export function headingId(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s/g, '-');
}

/** A link in the markdown, as an address of this site where there is one. */
function siteHref(href: string) {
  if (/^[a-z]+:/.test(href) || href.startsWith('#')) return href;
  const [path = '', hash = ''] = href.split('#');
  const anchor = hash ? `#${hash}` : '';
  const file = path.replace(/^(\.\.\/|\.\/)+/, '').replace(/^docs\//, '');
  if (file === 'README.md') return `/docs${anchor}`;
  if (file === 'progress-bar.md') return `/docs/progress-bar${anchor}`;
  if (file === 'api.md') return `/docs/api${anchor}`;
  if (file === 'how-it-works.md') return `/docs/how-it-works${anchor}`;
  return `${GITHUB}${path.replace(/^(\.\.\/|\.\/)+/, '')}${anchor}`;
}

function escapeAttribute(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
}

const marked = new Marked({
  gfm: true,
  renderer: {
    heading({ tokens, depth, text }: Tokens.Heading) {
      const inner = this.parser.parseInline(tokens);
      return `<h${depth} id="${headingId(text)}">${inner}</h${depth}>\n`;
    },
    code({ text }: Tokens.Code) {
      return `<figure class="code"><pre><code>${highlight(text)}</code></pre>${COPY_BUTTON}</figure>\n`;
    },
    link({ href, title, tokens }: Tokens.Link) {
      const inner = this.parser.parseInline(tokens);
      const titled = title ? ` title="${escapeAttribute(title)}"` : '';
      return `<a href="${escapeAttribute(siteHref(href))}"${titled}>${inner}</a>`;
    },
  },
});

export type DocHeading = { id: string; text: string };

/** A docs page: its HTML and its second-level headings, for the menu. */
export function docPage(slug: string) {
  const markdown = markdownOf(slug);
  const headings: DocHeading[] = marked
    .lexer(markdown)
    .filter(
      (token): token is Tokens.Heading =>
        token.type === 'heading' && token.depth === 2,
    )
    .map((token) => ({
      id: headingId(token.text),
      // A long name in the menu breaks after its "(", not inside a word.
      text: token.text.replaceAll('`', '').replaceAll('(', `(${BREAK_HERE}`),
    }));
  const html = marked.parse(markdown, { async: false });
  return { html, headings };
}
