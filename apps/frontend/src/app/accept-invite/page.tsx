'use client';

import { Suspense } from 'react';
import AcceptInviteForm from '@/components/auth/accept-invite-form';

export default function AcceptInvitePage() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center px-4">
      <div className="mx-auto w-full sm:w-96">
        <Suspense fallback={null}>
          <AcceptInviteForm />
        </Suspense>
      </div>
    </div>
  );
}
