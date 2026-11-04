'use client';

import { useEffect } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CenteredMessage } from '@/components/ui/CenteredMessage';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <CenteredMessage title="Technical knockout">
      <ErrorBanner message={error.message || 'Something went wrong on this page.'} className="w-full text-left" />
      <div className="flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/" variant="outline">
          Home
        </ButtonLink>
      </div>
    </CenteredMessage>
  );
}
