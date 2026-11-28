import * as stylex from '@stylexjs/stylex';
import { createFileRoute } from '@tanstack/react-router';
import { s } from '../components/styles';

export const Route = createFileRoute('/about')({ component: About });
function About() {
  return (
    <div {...stylex.props(s.stack)}>
      <p {...stylex.props(s.eyebrow)}>BUILT FOR MOMENTUM</p>
      <h1 {...stylex.props(s.heading)}>Small footprint. Room to grow.</h1>
      <p {...stylex.props(s.prose)}>
        Velocity is a performance demo with 10,000 fictional projects. Search, filter, open a
        project, and create something new. Projects you create stay in this browser; sample activity
        is illustrative.
      </p>
      <section {...stylex.props(s.panel, s.stack)}>
        <h2 {...stylex.props(s.title)}>A fast foundation</h2>
        <p {...stylex.props(s.prose)}>
          This build uses {__RENDERER__}, React Compiler, TanStack Router and Query, and extracted
          StyleX CSS. Routes load on intent; the project editor and overview chart load when you
          need them.
        </p>
        <h2 {...stylex.props(s.title)}>Measure what matters</h2>
        <p {...stylex.props(s.prose)}>
          Production checks enforce Brotli budgets of 150 kB for cold-entry JavaScript, 50 kB for
          route startup JavaScript, and 20 kB for first-view CSS. The repository includes
          cold-entry, navigation, filtering, form, and renderer comparison checks.
        </p>
        <p {...stylex.props(s.small)}>
          Renderer: {__RENDERER__} · Release: {__RELEASE__}
        </p>
      </section>
    </div>
  );
}
