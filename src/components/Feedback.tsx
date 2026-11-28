import * as stylex from '@stylexjs/stylex';
import { type ErrorComponentProps, Link, useRouter } from '@tanstack/react-router';
import { s } from './styles';

export function Pending() {
  return (
    <div role="status" {...stylex.props(s.loading)}>
      Getting your workspace ready…
    </div>
  );
}
export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div role="alert" {...stylex.props(s.error)}>
      <h1 {...stylex.props(s.title)}>Something interrupted the flow.</h1>
      <p>{error instanceof Error ? error.message : 'Please try loading this page again.'}</p>
      <button type="button" onClick={() => void router.invalidate()} {...stylex.props(s.button)}>
        Try again
      </button>
      <Link to="/">Back to projects</Link>
    </div>
  );
}
export function NotFound() {
  return (
    <div {...stylex.props(s.panel, s.stack)}>
      <h1 {...stylex.props(s.heading)}>This path ends here.</h1>
      <p {...stylex.props(s.prose)}>We couldn't find that project or page.</p>
      <Link to="/" {...stylex.props(s.button)}>
        Back to projects
      </Link>
    </div>
  );
}
