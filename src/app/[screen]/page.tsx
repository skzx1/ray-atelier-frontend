import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Storefront from '@/components/storefront';
import { isScreen, screenTitles } from '@/lib/screens';

type Props = { params: Promise<{ screen: string }> };

export function generateStaticParams() {
  return Object.keys(screenTitles).map(screen => ({ screen }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { screen } = await params;
  if (!isScreen(screen)) notFound();
  return { title: `${screenTitles[screen]} · Ray Atelier` };
}

export default async function ScreenPage({ params }: Props) {
  const { screen } = await params;
  if (!isScreen(screen)) notFound();
  return <Storefront initialView={screen} />;
}
