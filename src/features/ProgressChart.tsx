import * as stylex from '@stylexjs/stylex';
import { s } from '../components/styles';
import { type Project, statuses } from '../lib/projects';

const c = stylex.create({
  chart: { margin: '-12px 0 36px', padding: 24, backgroundColor: '#eff4e6', borderRadius: 12 },
  row: {
    display: 'grid',
    gridTemplateColumns: '100px 1fr 50px',
    gap: 12,
    alignItems: 'center',
    marginTop: 18,
    fontSize: 11,
    color: '#748665',
  },
  bar: { height: 14, backgroundColor: '#e0e9d2', borderRadius: 4, overflow: 'hidden' },
});

export default function ProgressChart({ projects }: { projects: Project[] }) {
  return (
    <section aria-label="Project status overview" {...stylex.props(c.chart)}>
      <h2 {...stylex.props(s.title)}>Every step counts.</h2>
      <p {...stylex.props(s.subheading)}>
        A live view of all {projects.length.toLocaleString()} projects in your workspace.
      </p>
      {statuses.map((status) => {
        const count = projects.filter((project) => project.status === status).length;
        return (
          <div key={status} {...stylex.props(c.row)}>
            <span>{status}</span>
            <div {...stylex.props(c.bar)}>
              <div {...stylex.props(s.fill((count / projects.length) * 100))} />
            </div>
            <span>{count.toLocaleString()}</span>
          </div>
        );
      })}
    </section>
  );
}
