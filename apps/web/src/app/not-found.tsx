import { ButtonLink } from '@/components/ui/Button';
import { CenteredMessage } from '@/components/ui/CenteredMessage';

export default function NotFound() {
  return (
    <CenteredMessage title="Wrong arena">
      <p className="text-lg text-gray-400">This page doesn&apos;t exist.</p>
      <div className="flex gap-3">
        <ButtonLink href="/join">Join a room</ButtonLink>
        <ButtonLink href="/" variant="outline">
          Create a team
        </ButtonLink>
      </div>
    </CenteredMessage>
  );
}
