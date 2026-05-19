import { PublicSiteClient } from "./public-site-client";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function PublicSitePage({ params }: Props) {
  const { slug } = await params;
  return <PublicSiteClient slug={slug} />;
}
