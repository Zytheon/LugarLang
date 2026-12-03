
import { test, expect } from '@playwright/test';
import { testContent } from './fixtures/content';

test.beforeEach(async ({ page }) => {
    await page.route(
        'https://lugarlang-api.onrender.com/api/content',
        async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(testContent),
            });
        }
    );

    await page.goto('/');
});

test('Discover page loads LugarLang content', async ({ page }) => {
    await expect(
        page.getByRole('heading', {
            name: 'Welcome to Northern Mindanao',
        })
    ).toBeVisible();

    await expect(
        page.getByText(
            'Discover places, experiences, and local services.'
        )
    ).toBeVisible();

    await expect(
        page.getByRole('heading', {
            name: 'Explore by category',
        })
    ).toBeVisible();

    await expect(
        page.getByRole('heading', {
            name: 'Food',
            level: 2,
        })
    ).toBeVisible();

    await expect(
        page.getByRole('heading', {
            name: 'Offices',
            level: 2,
        })
    ).toBeVisible();
});

test('categories are displayed', async ({ page }) => {
    await expect(
        page.getByRole('button', {
            name: 'Food',
            exact: true,
        })
    ).toBeVisible();

    await expect(
        page.getByRole('button', {
            name: 'Offices',
            exact: true,
        })
    ).toBeVisible();
});

test('selecting a category navigates to its places', async ({ page }) => {
    await page.getByRole('button', {
        name: 'Food',
        exact: true,
    }).click();

    await expect(
        page.locator('#category-food')
    ).toBeInViewport();

    await expect(
        page.locator('#category-food').getByRole('heading', {
            name: 'Food',
            level: 2,
        })
    ).toBeVisible();

    await expect(
        page.locator('#category-food .place-tile').filter({
            hasText: 'Cucina Higala',
        })
    ).toBeVisible();

    await expect(
        page.locator('#category-offices .place-tile').filter({
            hasText: 'Test Office',
        })
    ).toBeVisible();
});

test('selecting a place opens its details', async ({ page }) => {
    await page.locator('#category-food .place-tile').filter({
        hasText: 'Cucina Higala',
    }).click();

    await expect(
        page.getByRole('heading', {
            name: 'Cucina Higala',
            level: 1,
        })
    ).toBeVisible();

    await expect(
        page.getByText('About this place')
    ).toBeVisible();
});

test('returning from place details restores Discover', async ({ page }) => {
    await page.locator('#category-food .place-tile').filter({
        hasText: 'Cucina Higala',
    }).click();

    await page.getByRole('button', {
        name: /Back to Discover/,
    }).click();

    await expect(
        page.getByRole('heading', {
            name: 'Welcome to Northern Mindanao',
        })
    ).toBeVisible();

    await expect(
        page.getByRole('heading', {
            name: 'Explore by category',
        })
    ).toBeVisible();
});
