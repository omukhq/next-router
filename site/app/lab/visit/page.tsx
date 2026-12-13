import { Suspense } from 'react';
import { Visit } from './visit';

export default function VisitPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Visit />
    </Suspense>
  );
}
