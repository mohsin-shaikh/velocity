import * as stylex from '@stylexjs/stylex';
import { lazy, Suspense, useMemo, useState } from 'react';
import { type Project, statuses } from '../lib/projects';
import { Pending } from './Feedback';
import { Icon } from './Icon';
import { s } from './styles';

const loadChart = () => import('../features/ProgressChart');
const ProgressChart = lazy(loadChart);
const warmChart = () => void loadChart().catch(() => {});
export function WorkspaceIntro({
  projects,
  warmEditor,
  onNew,
}: {
  projects: Project[];
  warmEditor: () => void;
  onNew: () => void;
}) {
  const [chartOpen, setChartOpen] = useState(false);
  const stats = useMemo(
    () => statuses.map((value) => projects.filter((p) => p.status === value).length),
    [projects],
  );
  return (
    <>
      <div {...stylex.props(s.hero)}>
        <div>
          <p {...stylex.props(s.eyebrow)}>MAKE ROOM FOR WHAT MATTERS</p>
          <h1 {...stylex.props(s.heading)}>
            Good work moves fast<span {...stylex.props(s.green)}>.</span>
          </h1>
          <p {...stylex.props(s.subheading)}>
            A little clarity. A shared direction. Everything your team is moving forward.
          </p>
        </div>
        <button
          type="button"
          onMouseEnter={warmEditor}
          onFocus={warmEditor}
          onTouchStart={warmEditor}
          onClick={onNew}
          {...stylex.props(s.button, s.primary)}
        >
          <Icon name="plus" size={16} /> New project
        </button>
      </div>
      <section aria-label="Workspace overview" {...stylex.props(s.stats)}>
        {[
          {
            label: 'Total projects',
            value: projects.length,
            foot: 'One shared workspace',
            icon: 'grid',
          },
          {
            label: 'In progress',
            value: stats[0],
            foot: 'Good things are taking shape',
            icon: 'pulse',
          },
          { label: 'In review', value: stats[2], foot: 'The finishing touches', icon: 'clock' },
          { label: 'Completed', value: stats[3], foot: 'Made it across the line', icon: 'check' },
        ].map((item, i) => (
          <div key={item.label} {...stylex.props(s.stat, i === 1 && s.statAccent)}>
            <div {...stylex.props(s.statTop)}>
              {item.label}
              <Icon name={item.icon} size={16} />
            </div>
            <div {...stylex.props(s.statNumber)}>{item.value?.toLocaleString()}</div>
            <div {...stylex.props(s.statFoot)}>
              <span {...stylex.props(s.liveDot)} />
              {item.foot}
            </div>
          </div>
        ))}
      </section>
      <div {...stylex.props(s.banner)}>
        <div {...stylex.props(s.bannerText)}>
          <span {...stylex.props(s.bannerIcon)}>
            <Icon name="leaf" size={24} />
          </span>
          <div>
            <p {...stylex.props(s.bannerTitle)}>Big ideas. Steady progress.</p>
            <p {...stylex.props(s.bannerSub)}>
              Take a step back and see how your team's work is coming together.
            </p>
          </div>
        </div>
        <button
          type="button"
          onMouseEnter={warmChart}
          onFocus={warmChart}
          onTouchStart={warmChart}
          onClick={() => setChartOpen((value) => !value)}
          aria-expanded={chartOpen}
          {...stylex.props(s.button, s.bannerButton)}
        >
          {chartOpen ? 'Hide overview' : 'View overview'}
          <Icon name="arrow" size={14} />
        </button>
      </div>
      {chartOpen ? (
        <Suspense fallback={<Pending />}>
          <ProgressChart projects={projects} />
        </Suspense>
      ) : null}
    </>
  );
}
