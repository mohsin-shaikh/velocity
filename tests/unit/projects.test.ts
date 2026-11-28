import { describe, expect, test } from 'bun:test';
import { filterProjects, type Project } from '../../src/lib/projects';

const projects: Project[] = [
  {
    id: '1',
    name: 'Brand refresh',
    description: '',
    team: 'Design',
    owner: 'Jamie Chen',
    status: 'In progress',
    progress: 40,
    due: '2026-12-01',
    color: 0,
  },
  {
    id: '2',
    name: 'Platform launch',
    description: '',
    team: 'Engineering',
    owner: 'Alex Morgan',
    status: 'Completed',
    progress: 100,
    due: '2026-12-02',
    color: 1,
  },
];
describe('project filtering', () => {
  test('combines text, status, and team instead of resetting other filters', () => {
    expect(filterProjects(projects, '  JAMIE ', 'In progress', 'Design')).toEqual(
      projects.slice(0, 1),
    );
    expect(filterProjects(projects, 'Jamie', 'Completed', 'Design')).toEqual([]);
    expect(filterProjects(projects, 'Jamie', 'In progress', 'Engineering')).toEqual([]);
  });
  test('searches teams and keeps the source order intact', () => {
    expect(filterProjects(projects, 'engineer', 'All projects', 'All teams')).toEqual(
      projects.slice(1, 2),
    );
    expect(filterProjects(projects, '', 'All projects', 'All teams')).toEqual(projects);
    expect(projects[0]?.name).toBe('Brand refresh');
  });
});
