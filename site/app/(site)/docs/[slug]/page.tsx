import { notFound } from 'next/navigation';
import { Doc } from '@/components/doc';
import { DOC_PAGES } from '@/lib/docs';

export const dynamicParams = false;

export function generateStaticParams() {
  return DOC_PAGES.filter((page) => page.slug).map((page) => ({
    slug: page.slug,
  }));
}

export async function generateMetadata({ params }: PageProps<'/docs/[slug]'>) {
  const { slug } = await params;
  return { title: DOC_PAGES.find((page) => page.slug === slug)?.title };
}

export default async function DocsPage({ params }: PageProps<'/docs/[slug]'>) {
  const { slug } = await params;
  if (!DOC_PAGES.some((page) => page.slug === slug)) notFound();
  return <Doc slug={slug} />;
}
