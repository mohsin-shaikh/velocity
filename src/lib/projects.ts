export const statuses = ['In progress', 'Planning', 'In review', 'Completed'] as const;
export type Status = (typeof statuses)[number];
export interface Project {
  id: string;
  name: string;
  description: string;
  team: string;
  status: Status;
  progress: number;
  due: string;
  owner: string;
  color: number;
}
export const PAGE_SIZE = 24;

export function filterProjects(projects: Project[], search: string, status: string, team: string) {
  const needle = search.trim().toLowerCase();
  return projects.filter(
    (project) =>
      (status === 'All projects' || project.status === status) &&
      (team === 'All teams' || project.team === team) &&
      (!needle ||
        `${project.name} ${project.team} ${project.owner}`.toLowerCase().includes(needle)),
  );
}

export function readSavedProjects(): Project[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('velocity:projects:v1') ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (p): p is Project =>
        Boolean(p) &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        typeof p.description === 'string' &&
        typeof p.team === 'string' &&
        statuses.includes(p.status) &&
        typeof p.progress === 'number' &&
        typeof p.due === 'string' &&
        typeof p.owner === 'string' &&
        typeof p.color === 'number',
    );
  } catch {
    return [];
  }
}
