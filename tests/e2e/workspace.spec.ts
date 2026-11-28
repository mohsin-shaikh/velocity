import { expect, test } from '@playwright/test';

test('cold entry loads only startup code and filters realistic data', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByTestId('project-row')).toHaveCount(24);
  expect(scripts.some((url) => /ProjectEditor-|ProgressChart-/.test(url))).toBe(false);
  const search = page.getByRole('textbox', { name: 'Search projects' });
  await search.pressSequentially('brand', { delay: 35 });
  await expect(page.getByTestId('result-count')).toHaveText('834 projects');
  await page.getByRole('button', { name: 'In progress', exact: true }).click();
  await page.getByLabel('Filter by team').selectOption('Design');
  await expect(page.getByTestId('result-count')).toHaveText('167 projects');
  await search.fill('nothing-matches-this');
  await expect(page.getByText('No projects match these filters.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByTestId('result-count')).toHaveText('10,000 projects');
  await page.getByLabel('Sort projects').selectOption('progress');
  await expect(page.getByTestId('project-row').first()).toContainText('100%');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('Page 2 of 417')).toBeVisible();
});

test('direct detail links and cached navigation work', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/projects/project-1');
  await expect(page.getByRole('heading', { name: 'Brand refresh', exact: true })).toBeVisible();
  await expect(page.getByText('Project lead:')).toBeVisible();
  await page.getByRole('link', { name: '← All projects' }).click();
  await expect(page.getByTestId('project-row')).toHaveCount(24);
  await page.getByRole('link', { name: 'Brand refresh', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Brand refresh', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
  await page.goto('/projects/missing');
  await expect(page.getByRole('heading', { name: 'This path ends here.' })).toBeVisible();
});

test('cold activation opens a portal form and persists its result', async ({ page, isMobile }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: 'New project', exact: true });
  await expect(button).toBeVisible();
  if (isMobile) await button.tap();
  else await button.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Project name').fill('A new beginning');
  await dialog.getByLabel('Description').fill('A project created by the browser test');
  await dialog.getByRole('button', { name: 'Create project' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('status')).toContainText('A new beginning is ready');
  await page.getByRole('link', { name: 'A new beginning', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A new beginning', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'A new beginning', exact: true })).toBeVisible();
});

test('lazy overview and native modal dismissal work', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'View overview' }).click();
  await expect(page.getByRole('heading', { name: 'Every step counts.' })).toBeVisible();
  await page.getByRole('button', { name: 'Hide overview' }).click();
  await expect(page.getByRole('heading', { name: 'Every step counts.' })).not.toBeVisible();
  await page.getByRole('button', { name: 'New project', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('link', { name: 'Team activity' }).click();
  await expect(page.getByRole('heading', { name: 'Work, in motion.' })).toBeVisible();
});

test('failed data requests expose recovery and unknown paths stay usable', async ({ page }) => {
  await page.route('**/data/projects.json', (route) =>
    route.fulfill({ status: 503, body: 'Unavailable' }),
  );
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Could not load workspace');
  await page.unroute('**/data/projects.json');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByTestId('project-row')).toHaveCount(24);
  await page.goto('/not-a-real-page');
  await expect(page.getByRole('heading', { name: 'This path ends here.' })).toBeVisible();
});

test('keyboard intent warms the editor without opening it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('project-row')).toHaveCount(24);
  const moduleLoaded = page.waitForResponse((response) =>
    /\/ProjectEditor-.*\.js$/.test(response.url()),
  );
  await page.getByRole('button', { name: 'New project', exact: true }).focus();
  await moduleLoaded;
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'New project', exact: true }).press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('secondary activity does not block required project content', async ({ page }) => {
  let releaseActivity: (() => Promise<void>) | undefined;
  await page.route('**/data/activity.json', (route) => {
    releaseActivity = () => route.fulfill({ json: [] });
  });
  await page.goto('/projects/project-1');
  await expect(page.getByRole('heading', { name: 'Brand refresh', exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Getting your workspace ready');
  if (!releaseActivity)
    throw new Error('Expected the secondary query to start in the route loader');
  await releaseActivity();
  await expect(page.getByRole('status')).not.toBeVisible();
});
