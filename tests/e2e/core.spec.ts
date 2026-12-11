import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mockDomain } from '../../src/lib/engine/mock.ts';
import { readingQuestions } from '../../src/lib/practice/reading.ts';

async function seedProgress(page: Page, xp = 0) {
	await page.addInitScript(total => {
		if (!localStorage.getItem('bh:v1')) localStorage.setItem('bh:v1', JSON.stringify({ version: 1, xp: total }));
	}, xp);
}

async function seedHiddenQuestions(page: Page, hidden: string[]) {
	await page.addInitScript(ids => {
		localStorage.setItem('bh:v1', JSON.stringify({ version: 2, profile: { onboarded: true }, hidden: ids }));
	}, hidden);
}

test('a new player gets onboarding and can skip to home', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/start$/);
	await page.getByRole('button', { name: 'Skip setup' }).click();
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByText('Daily Brainhack', { exact: true }).first()).toBeVisible();
});

test('a player can match a pair with the keyboard', async ({ page }) => {
	await seedProgress(page);
	await page.goto('/games/match?seed=42&bank=2&target=10');
	await expect(page.getByText('Friend challenge', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Start', exact: true }).press('Enter');
	const word = page.locator('[data-match-side="word"]').first();
	const pair = await word.getAttribute('data-match-pair');
	const meaning = page.locator(`[data-match-side="meaning"][data-match-pair="${pair}"]`);
	await page.keyboard.press('1');
	await page.keyboard.press(await meaning.locator('.key').innerText());
	await expect(word).toBeDisabled();
	await expect(meaning).toBeDisabled();
});

test('IELTS grammar and vocabulary drills start on a phone', async ({ page }) => {
	await seedProgress(page);
	await page.setViewportSize({ width: 375, height: 812 });
	for (const [link, title] of [['Grammar practice', 'IELTS Grammar'], ['Vocabulary practice', 'IELTS Vocabulary']] as const) {
		await page.goto('/practice/ielts-reading');
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await page.getByRole('link', { name: link, exact: true }).click();
		await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Start practice' }).click();
		await expect(page.getByRole('button', { name: 'Check', exact: true })).toBeVisible();
	}
});

test('Reading & Writing plays two full adaptive modules', async ({ page }) => {
	await seedProgress(page);
	await page.goto('/mock');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await page.getByRole('button', { name: /^Reading & Writing/ }).click();
	const questions = page.getByRole('navigation', { name: 'Jump to question' }).getByRole('button');
	await expect(questions).toHaveCount(27);
	await page.getByRole('button', { name: 'Finish module', exact: true }).click();
	await page.getByRole('button', { name: 'Submit module', exact: true }).click();
	await page.getByRole('button', { name: 'Start module two', exact: true }).click();
	await expect(questions).toHaveCount(27);
	await expect(page.getByText('Module 2 of 2', { exact: true })).toBeVisible();
});

test('SAT practice renders the chart on mobile and scores an evidence answer', async ({ page }) => {
	const hidden = readingQuestions('sat').filter(item => item.id !== 'sat-reading-evidence-library-lockers').map(item => item.id);
	await seedHiddenQuestions(page, hidden);
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/practice/sat-reading');
	await page.getByRole('button', { name: 'Start practice' }).click();
	const chart = page.getByRole('table', { name: 'Share collected after closing (%)' });
	const hill = chart.getByRole('row', { name: /Hill/ });
	await expect(chart.getByText('Scale 0–100')).toBeVisible();
	await expect(hill.getByRole('cell')).toHaveText(['31', '52']);
	const bars = await hill.locator('[aria-hidden=true] > span').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width));
	expect(bars[0]).toBeGreaterThan(0);
	expect(bars[1]).toBeGreaterThan(bars[0]!);
	expect(await chart.evaluate(table => table.getBoundingClientRect().right)).toBeLessThanOrEqual(375);
	const scan = await new AxeBuilder({ page }).include('table').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
	expect(scan.violations).toEqual([]);
	await page.getByText(/Hill gained 21 percentage points/).click();
	await page.getByRole('button', { name: 'Check', exact: true }).click();
	await expect(page.getByRole('img', { name: 'correct answer' })).toBeVisible();
	await page.getByRole('button', { name: 'See results' }).click();
	await expect(page.getByRole('link', { name: 'Back to practice' })).toBeVisible();
});

test('the SAT mock serves the evidence table and accepts a response', async ({ page }) => {
	const hidden = readingQuestions('sat').filter(item => mockDomain(item, 'rw') === 'information' &&
		item.id !== 'sat-reading-evidence-street-temperatures').map(item => item.id);
	await seedHiddenQuestions(page, hidden);
	await page.goto('/mock');
	await page.getByRole('button', { name: /^Reading & Writing/ }).click();
	const questionNav = page.getByRole('navigation', { name: 'Jump to question' });
	const table = page.getByRole('table', { name: 'Mean street-surface temperature (°C)' });
	const questions = questionNav.getByRole('button');
	await expect(questions).toHaveCount(27);
	for (const question of await questions.all()) {
		await question.click();
		if (await table.isVisible()) break;
	}
	await expect(table.getByRole('row', { name: /Afternoon sun/ }).getByRole('cell')).toHaveText(['39', '37']);
	await page.getByRole('radio', { name: /gaps rose from 3°C to 9°C for brick/ }).check();
	await page.getByRole('button', { name: 'Finish module' }).click();
	await expect(page.getByRole('group', { name: 'Confirm module submission' })).toContainText('1 of 27 answered');
});

test('a boss loads anonymous calibration and starts with an expert question', async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem('bh:v1', JSON.stringify({
			version: 1,
			skills: { 'sat/words-in-context': { rating: 1100, attempts: 12, correct: 10, lastSeen: 0 } }
		}));
	});
	await page.route('**/api/account?op=calibration', route => route.fulfill({ json: [] }));
	const feed = page.waitForResponse(response => response.url().endsWith('?op=calibration'));
	await page.goto('/boss/sat-vocabulary');
	await expect(page.getByRole('heading', { name: 'Words in Context Gauntlet' })).toBeVisible();
	expect((await feed).status()).toBe(200);
	await page.getByRole('button', { name: 'Fight', exact: true }).click();
	await expect(page.locator('[id^="stem-sat-expert-words-in-context"]')).toBeVisible();
});

test('XP unlocks cosmetics, which survive reload, and sound stays opt-in', async ({ page }) => {
	await seedProgress(page, 2800);
	await page.addInitScript(() => {
		const createOscillator = AudioContext.prototype.createOscillator;
		AudioContext.prototype.createOscillator = function (this: AudioContext) {
			document.documentElement.dataset.testSound = 'played';
			return createOscillator.call(this);
		};
	});
	await page.goto('/settings');
	const sound = page.getByRole('switch', { name: /Answer sounds/ });
	await expect(sound).not.toBeChecked();
	await expect(page.locator('html')).not.toHaveAttribute('data-test-sound', 'played');
	await sound.check();
	await expect(page.locator('html')).toHaveAttribute('data-test-sound', 'played');
	await page.getByRole('radio', { name: 'Deep Sea', exact: true }).check();
	await page.getByRole('radio', { name: 'Trophy', exact: true }).check();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean');
	await page.reload();
	await expect(sound).toBeChecked();
	await expect(page.getByRole('radio', { name: 'Trophy', exact: true })).toBeChecked();
	await page.goto('/stats');
	await expect(page.getByRole('img', { name: 'Trophy avatar' })).toBeVisible();
});

test('cosmetics stay locked for a new player', async ({ page }) => {
	await seedProgress(page);
	await page.goto('/settings');
	await expect(page.getByRole('radio', { name: /Deep Sea.*level 4/i })).toBeDisabled();
	await expect(page.getByRole('radio', { name: /Trophy.*level 8/i })).toBeDisabled();
	await expect(page.getByRole('radio', { name: 'Bolt', exact: true })).toBeChecked();
});

test('mobile practice and settings pass automated accessibility checks', async ({ page }) => {
	await seedProgress(page);
	await page.setViewportSize({ width: 375, height: 812 });
	for (const path of ['/practice', '/settings']) {
		await page.goto(path);
		await expect(page.getByRole('main')).toBeVisible();
		const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
		expect(scan.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([]);
	}
});
