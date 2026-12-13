import { docPage } from '@/lib/docs';

/** A docs page's text, from the repo's markdown. */
export function Doc({ slug }: { slug: string }) {
  const { html } = docPage(slug);
  return (
    <article
      className="prose"
      // Made at build time from the repo's own markdown files.
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the repo's own docs
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
