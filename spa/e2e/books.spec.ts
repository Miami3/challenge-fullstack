import { test, expect, type Page } from '@playwright/test'

const PAGE_SIZE = 5
const TOTAL = PAGE_SIZE * 3 + 2 // 4 pages

// 1x1 transparent PNG, so cover requests resolve without hitting the network
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

/** Replaces the Open Library API with deterministic data. */
async function mockOpenLibrary(page: Page) {
  await page.route('**/search.json*', async (route) => {
    const pageNumber = Number(new URL(route.request().url()).searchParams.get('page'))
    const docs = Array.from({ length: PAGE_SIZE }, (_, i) => {
      const n = (pageNumber - 1) * PAGE_SIZE + i + 1
      return {
        key: `/works/OL${n}W`,
        title: `Book ${n}`,
        author_name: ['Stephen King'],
        first_publish_year: 1970 + n,
        cover_i: 1000 + n,
        ratings_average: 4.2,
      }
    })
    await route.fulfill({ json: { numFound: TOTAL, docs } })
  })

  await page.route('**/works/*.json', async (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-1)!.replace('.json', '')
    await route.fulfill({ json: { description: `Description of ${id}` } })
  })

  await page.route('https://covers.openlibrary.org/**', (route) =>
    route.fulfill({ body: PIXEL, contentType: 'image/png' }),
  )
}

test.beforeEach(async ({ page }) => {
  await mockOpenLibrary(page)
  await page.goto('/')
})

test('lists five books on the first page', async ({ page }) => {
  await expect(page.getByRole('button', { name: /^Book \d/ })).toHaveCount(PAGE_SIZE)
  await expect(page.getByRole('button', { name: /^Book 1\b/ })).toBeVisible()
  await expect(page.getByText('Page 1 of 4')).toBeVisible()
})

test('navigates between pages', async ({ page }) => {
  await page.getByRole('button', { name: 'Next page' }).click()

  await expect(page.getByText('Page 2 of 4')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Book 6\b/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Book 1\b/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Previous page' }).click()

  await expect(page.getByText('Page 1 of 4')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Book 1\b/ })).toBeVisible()
})

test('keeps the current page in the URL', async ({ page }) => {
  await expect(page).toHaveURL(/\/$/)

  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByText('Page 2 of 4')).toBeVisible()
  await expect(page).toHaveURL(/\?page=2$/)

  await page.getByRole('button', { name: 'Previous page' }).click()
  await expect(page.getByText('Page 1 of 4')).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
})

test('opens the page given in the URL', async ({ page }) => {
  await page.goto('/?page=3')

  await expect(page.getByText('Page 3 of 4')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Book 11\b/ })).toBeVisible()
})

test('restores the previous page with the browser back button', async ({ page }) => {
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByRole('button', { name: /^Book 6\b/ })).toBeVisible()

  await page.goBack()

  await expect(page.getByText('Page 1 of 4')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Book 1\b/ })).toBeVisible()

  await page.goForward()

  await expect(page.getByText('Page 2 of 4')).toBeVisible()
})

test('falls back to the first page for an invalid page in the URL', async ({ page }) => {
  await page.goto('/?page=abc')

  await expect(page.getByText('Page 1 of 4')).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
})

test('moves to the last page when the URL points past the end', async ({ page }) => {
  await page.goto('/?page=999')

  await expect(page.getByText('Page 4 of 4')).toBeVisible()
  await expect(page).toHaveURL(/\?page=4$/)
})

test('cannot go before the first or past the last page', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Previous page' })).toBeDisabled()

  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page.getByText(`Page ${i + 2} of 4`)).toBeVisible()
  }

  await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled()
})

test('expands and collapses a book description', async ({ page }) => {
  const title = page.getByRole('button', { name: /^Book 1\b/ })
  await expect(title).toHaveAttribute('aria-expanded', 'false')

  await title.click()

  await expect(title).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText('Description of OL1W')).toBeVisible()

  await title.click()

  await expect(title).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByText('Description of OL1W')).toBeHidden()
})

test('only one description is open at a time', async ({ page }) => {
  await page.getByRole('button', { name: /^Book 1\b/ }).click()
  await expect(page.getByText('Description of OL1W')).toBeVisible()

  await page.getByRole('button', { name: /^Book 2\b/ }).click()

  await expect(page.getByText('Description of OL2W')).toBeVisible()
  await expect(page.getByText('Description of OL1W')).toBeHidden()
})

test('opens a cover full screen and closes it with Escape', async ({ page }) => {
  await page.getByRole('button', { name: 'View cover of Book 1' }).click()

  const viewer = page.getByRole('dialog')
  await expect(viewer).toBeVisible()
  await expect(viewer.getByRole('img', { name: 'Book 1' })).toBeAttached()

  await page.keyboard.press('Escape')

  await expect(viewer).toBeHidden()
})

test('shows an error when the books cannot be loaded', async ({ page }) => {
  await page.route('**/search.json*', (route) => route.fulfill({ status: 500, body: '{}' }))

  await page.reload()

  await expect(page.getByRole('alert')).toHaveText('Failed to load books.')
})
