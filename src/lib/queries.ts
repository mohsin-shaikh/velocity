import { QueryClient, queryOptions } from '@tanstack/react-query';
import { type Project, readSavedProjects } from './projects';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } },
});

async function getJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error(`Could not load workspace (${response.status}). Please retry.`);
  return response.json() as Promise<T>;
}

export const projectsOptions = queryOptions({
  queryKey: ['projects'],
  queryFn: async ({ signal }): Promise<Project[]> => {
    const projects = await getJson<Project[]>('/data/projects.json', signal);
    return [...readSavedProjects(), ...projects];
  },
});

export interface Activity {
  id: number;
  person: string;
  action: string;
  project: string;
  time: string;
}
export const activityOptions = queryOptions({
  queryKey: ['activity'],
  queryFn: ({ signal }) => getJson<Activity[]>('/data/activity.json', signal),
});
