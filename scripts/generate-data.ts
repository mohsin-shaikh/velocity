import { mkdir, writeFile } from 'node:fs/promises';
import type { Project } from '../src/lib/projects';

const names = [
  'Brand refresh',
  'Website redesign',
  'Mobile experience',
  'Design system',
  'Customer insights',
  'Summer campaign',
  'Platform launch',
  'Onboarding flow',
  'Product roadmap',
  'Community hub',
  'Analytics workspace',
  'Member experience',
];
const descriptions = [
  'A fresh chapter for our identity',
  'A better home for big ideas',
  'Thoughtful details, on every screen',
  'Consistency that scales with us',
  'Listening to what matters most',
  'Making a little more noise',
  'Building what comes next',
  'A warmer welcome for everyone',
];
const teams = ['Design', 'Engineering', 'Product', 'Marketing', 'Operations'];
const owners = [
  'Alex Morgan',
  'Jamie Chen',
  'Sam Rivera',
  'Taylor Kim',
  'Jordan Lee',
  'Casey Patel',
];
const statuses = ['In progress', 'Planning', 'In review', 'Completed'] as const;
const projects: Project[] = Array.from({ length: 10_000 }, (_, index) => ({
  id: `project-${index + 1}`,
  name: `${names[index % names.length]}${index >= names.length ? ` / ${String(Math.floor(index / names.length) + 1).padStart(3, '0')}` : ''}`,
  description: descriptions[index % descriptions.length] ?? 'A shared direction',
  team: teams[index % teams.length] ?? 'Design',
  status: statuses[index % statuses.length] ?? 'Planning',
  progress: index % 4 === 3 ? 100 : index % 4 === 1 ? 0 : 25 + ((index * 17) % 70),
  due: `2026-12-${String(1 + ((index * 3) % 28)).padStart(2, '0')}`,
  owner: owners[index % owners.length] ?? 'Alex Morgan',
  color: index % 4,
}));
await mkdir('public/data', { recursive: true });
await writeFile('public/data/projects.json', JSON.stringify(projects));
await writeFile(
  'public/data/activity.json',
  JSON.stringify(
    Array.from({ length: 12 }, (_, index) => ({
      id: index,
      person: owners[index % owners.length],
      action: ['shared an update on', 'moved a step forward on', 'added the finishing touches to'][
        index % 3
      ],
      project: names[index % names.length],
      time: `${index + 1} hours ago`,
    })),
  ),
);
console.log(`Generated ${projects.length.toLocaleString()} deterministic sample projects.`);
