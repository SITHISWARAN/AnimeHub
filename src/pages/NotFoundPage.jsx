import { Link } from 'react-router-dom';
import { Container, StatePanel } from '../components/ui/index.js';

export function NotFoundPage() {
  return (
    <Container className="py-16 sm:py-24">
      <div className="max-w-xl">
        <StatePanel
          variant="empty"
          title="Page not found"
          description="The route you requested does not exist in AnimeHub. Return to the main overview to continue browsing."
          action={
            <Link
              to="/"
              className="inline-flex min-h-10 items-center justify-center bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
            >
              Back to Home
            </Link>
          }
        />
      </div>
    </Container>
  );
}
