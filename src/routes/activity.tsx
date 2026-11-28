import * as stylex from '@stylexjs/stylex';
import { createFileRoute } from '@tanstack/react-router';
import { ActivityFeed } from '../components/ActivityFeed';
import { s } from '../components/styles';
import { activityOptions } from '../lib/queries';

export const Route = createFileRoute('/activity')({
  loader: ({ context }) => context.queryClient.query(activityOptions),
  component: ActivityPage,
});

function ActivityPage() {
  return (
    <>
      <p {...stylex.props(s.eyebrow)}>A LITTLE MOMENTUM, EVERY DAY</p>
      <h1 {...stylex.props(s.heading)}>Work, in motion.</h1>
      <p {...stylex.props(s.subheading)}>The small steps that move the whole team forward.</p>
      <section {...stylex.props(s.panel)}>
        <ActivityFeed />
      </section>
    </>
  );
}
