import * as stylex from '@stylexjs/stylex';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { Suspense } from 'react';
import { ActivityFeed } from '../components/ActivityFeed';
import { Pending } from '../components/Feedback';
import { Icon } from '../components/Icon';
import { colors, s } from '../components/styles';
import { activityOptions, projectsOptions } from '../lib/queries';

export const Route = createFileRoute('/projects/$projectId')({
  loader: async ({ context, params }) => {
    void context.queryClient.query(activityOptions).catch(() => {});
    const projects = await context.queryClient.query(projectsOptions);
    if (!projects.some((project) => project.id === params.projectId)) throw notFound();
  },
  component: ProjectDetail,
});

function ProjectDetail() {
  const { projectId } = Route.useParams();
  const { data } = useSuspenseQuery(projectsOptions);
  const project = data.find((item) => item.id === projectId);
  if (!project) throw notFound();
  return (
    <>
      <Link to="/" {...stylex.props(s.textButton)}>
        ← All projects
      </Link>
      <div {...stylex.props(s.detailGrid)}>
        <section>
          <p {...stylex.props(s.eyebrow)}>PROJECT / {project.team.toUpperCase()}</p>
          <div {...stylex.props(s.projectCell)}>
            <span {...stylex.props(s.projectIcon, colors[project.color % 4])}>
              <Icon name="grid" />
            </span>
            <h1 {...stylex.props(s.heading)}>{project.name}</h1>
          </div>
          <p {...stylex.props(s.subheading)}>{project.description}</p>
          <div {...stylex.props(s.panel, s.stack)}>
            <h2 {...stylex.props(s.title)}>The next step is a shared one.</h2>
            <p {...stylex.props(s.prose)}>
              Bring the right people together, keep the goal in sight, and make a little progress
              every day. This project belongs to the {project.team.toLowerCase()} team.
            </p>
            <p {...stylex.props(s.prose)}>
              Project lead: <strong>{project.owner}</strong>
              <br />
              Due:{' '}
              {new Date(`${project.due}T00:00:00`).toLocaleDateString('en-US', {
                dateStyle: 'long',
              })}
            </p>
            <span {...stylex.props(s.badge)}>
              {project.status} · {project.progress}% complete
            </span>
            <div {...stylex.props(s.track)}>
              <div {...stylex.props(s.fill(project.progress))} />
            </div>
          </div>
        </section>
        <aside {...stylex.props(s.panel)}>
          <h2 {...stylex.props(s.title)}>Around the workspace</h2>
          <Suspense fallback={<Pending />}>
            <ActivityFeed limit={4} />
          </Suspense>
        </aside>
      </div>
    </>
  );
}
