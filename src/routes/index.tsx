import * as stylex from '@stylexjs/stylex';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense, useMemo, useState } from 'react';
import { Pending } from '../components/Feedback';
import { Icon } from '../components/Icon';
import { ProjectTable } from '../components/ProjectTable';
import { s } from '../components/styles';
import { WorkspaceIntro } from '../components/WorkspaceIntro';
import { filterProjects, PAGE_SIZE, statuses } from '../lib/projects';
import { projectsOptions } from '../lib/queries';

const loadEditor = () => import('../features/ProjectEditor');
const ProjectEditor = lazy(loadEditor);
const warmEditor = () => void loadEditor().catch(() => {});

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.query(projectsOptions),
  component: Projects,
});

function Projects() {
  const { data: projects } = useSuspenseQuery(projectsOptions);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All projects');
  const [team, setTeam] = useState('All teams');
  const [sort, setSort] = useState('recommended');
  const [page, setPage] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const filtered = useMemo(() => {
    const result = filterProjects(projects, search, status, team);
    if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'progress') result.sort((a, b) => b.progress - a.progress);
    if (sort === 'due') result.sort((a, b) => a.due.localeCompare(b.due));
    return result;
  }, [projects, search, status, team, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const teams = [...new Set(projects.map((p) => p.team))].sort();

  return (
    <>
      <WorkspaceIntro
        projects={projects}
        warmEditor={warmEditor}
        onNew={() => setEditorOpen(true)}
      />
      {notice ? (
        <p role="status" {...stylex.props(s.toast)}>
          {notice}
        </p>
      ) : null}
      <section aria-label="Projects">
        <div {...stylex.props(s.sectionHeading)}>
          <h2 {...stylex.props(s.title)}>
            Your projects<span {...stylex.props(s.count)}>{projects.length.toLocaleString()}</span>
          </h2>
          <span {...stylex.props(s.small)}>A space for every next step.</span>
        </div>
        <fieldset aria-label="Filter by status" {...stylex.props(s.tabs)}>
          {['All projects', ...statuses].map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={status === value}
              onClick={() => {
                setStatus(value);
                setPage(0);
              }}
              {...stylex.props(s.tab, status === value && s.tabActive)}
            >
              {value}
            </button>
          ))}
        </fieldset>
        <div {...stylex.props(s.toolbar)}>
          <label {...stylex.props(s.searchBox)}>
            <Icon name="search" size={16} />
            <input
              aria-label="Search projects"
              placeholder="Search projects, people, or teams…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              {...stylex.props(s.input)}
            />
          </label>
          <select
            aria-label="Filter by team"
            value={team}
            onChange={(event) => {
              setTeam(event.target.value);
              setPage(0);
            }}
            {...stylex.props(s.select)}
          >
            <option>All teams</option>
            {teams.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <span aria-live="polite" data-testid="result-count" {...stylex.props(s.toolbarEnd)}>
            {filtered.length.toLocaleString()} projects
          </span>
          <select
            aria-label="Sort projects"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(0);
            }}
            {...stylex.props(s.select)}
          >
            <option value="recommended">Sort: Recommended</option>
            <option value="name">Sort: Name</option>
            <option value="progress">Sort: Progress</option>
            <option value="due">Sort: Due date</option>
          </select>
        </div>
        <ProjectTable
          projects={visible}
          onClear={() => {
            setSearch('');
            setStatus('All projects');
            setTeam('All teams');
          }}
        />
        <div {...stylex.props(s.pagination)}>
          <span>
            Showing {filtered.length ? currentPage * PAGE_SIZE + 1 : 0}–
            {Math.min((currentPage + 1) * PAGE_SIZE, filtered.length)} of{' '}
            {filtered.length.toLocaleString()} projects
          </span>
          <div {...stylex.props(s.paginationButtons)}>
            <button
              type="button"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
              {...stylex.props(s.button)}
            >
              Previous
            </button>
            <span>
              Page {currentPage + 1} of {pageCount}
            </span>
            <button
              type="button"
              disabled={currentPage + 1 >= pageCount}
              onClick={() => setPage(currentPage + 1)}
              {...stylex.props(s.button)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
      <footer {...stylex.props(s.footer)}>
        <span>
          <span {...stylex.props(s.liveDot)} />
          All systems flowing
        </span>
        <span>Velocity / A calmer kind of productive</span>
      </footer>
      {editorOpen ? (
        <Suspense fallback={<Pending />}>
          <ProjectEditor
            onClose={() => setEditorOpen(false)}
            onSaved={(name) => {
              setEditorOpen(false);
              setNotice(`${name} is ready. Saved on this device.`);
              setPage(0);
              setSearch('');
              setStatus('All projects');
              setTeam('All teams');
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
