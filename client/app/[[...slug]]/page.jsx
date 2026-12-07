'use client';

import dynamic from 'next/dynamic';

const SahulatApp = dynamic(() => import('../../src/SahulatApp'), { ssr: false });

export default function CatchAllPage() {
  return <SahulatApp />;
}
