import * as stylex from '@stylexjs/stylex';
import { Link } from '@tanstack/react-router';
import type { Project } from '../lib/projects';
import { Icon } from './Icon';
import { colors, s } from './styles';

export function ProjectTable({ projects, onClear }: { projects: Project[]; onClear: () => void }) {
  return (
    <div {...stylex.props(s.tableWrap)}>
      <table {...stylex.props(s.table)}>
        <thead>
          <tr>
            {['Project name', 'Status', 'Progress', 'Team', 'Due date', 'Lead'].map((label) => (
              <th scope="col" key={label} {...stylex.props(s.th)}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project.id} {...stylex.props(s.row)} data-testid="project-row">
              <td {...stylex.props(s.td)}>
                <div {...stylex.props(s.projectCell)}>
                  <span {...stylex.props(s.projectIcon, colors[project.color % colors.length])}>
                    <Icon
                      name={['grid', 'leaf', 'chart', 'pulse'][project.color % 4] ?? 'grid'}
                      size={17}
                    />
                  </span>
                  <div>
                    <Link
                      to="/projects/$projectId"
                      params={{ projectId: project.id }}
                      {...stylex.props(s.projectName)}
                    >
                      {project.name}
                    </Link>
                    <p {...stylex.props(s.projectDescription)}>{project.description}</p>
                  </div>
                </div>
              </td>
              <td {...stylex.props(s.td)}>
                <span
                  {...stylex.props(
                    s.badge,
                    project.status === 'Planning' && s.badgePlanning,
                    project.status === 'In review' && s.badgeReview,
                    project.status === 'Completed' && s.badgeComplete,
                  )}
                >
                  ● {project.status}
                </span>
              </td>
              <td {...stylex.props(s.td)}>
                <div {...stylex.props(s.progress)}>
                  <div {...stylex.props(s.track)}>
                    <div {...stylex.props(s.fill(project.progress))} />
                  </div>
                  {project.progress}%
                </div>
              </td>
              <td {...stylex.props(s.td)}>{project.team}</td>
              <td {...stylex.props(s.td)}>
                {new Date(`${project.due}T00:00:00`).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
              </td>
              <td {...stylex.props(s.td)}>
                <span
                  role="img"
                  title={project.owner}
                  aria-label={project.owner}
                  {...stylex.props(s.initials)}
                >
                  {project.owner
                    .split(' ')
                    .map((word) => word[0])
                    .join('')}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!projects.length ? (
        <div {...stylex.props(s.empty)}>
          <p>No projects match these filters.</p>
          <button type="button" onClick={onClear} {...stylex.props(s.button)}>
            Clear filters
          </button>
        </div>
      ) : null}
    </div>
  );
}
