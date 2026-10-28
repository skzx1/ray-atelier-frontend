import { test, expect, type Page } from '@playwright/test';

const surface = (page: Page) => page.locator('[data-renderer]');
const bootstrap = {
  user: null, catalog: [], species: [], cart: [], orders: [], notifications: [], schedule: [],
  inventory: [], audit: [], report: null, work_queue: null, local_demo: false,
  settings: { shop_name: 'Ray Atelier', shop_description: 'เลือกรายตัว ดูแลทุกขั้นตอน', accepting_orders: false },
};
test.beforeEach(async ({ page }) => {
  await page.route('**/api/store', route => route.fulfill({ json: bootstrap }));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});
async function openLanding(page: Page) {
  await page.goto('/');
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
}
async function gpuRipples(page: Page) {
  return surface(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const gl = canvas.getContext('webgl')!;
    const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
    return Array.from({ length: 6 }, (_, i) => Array.from(gl.getUniform(program, gl.getUniformLocation(program, `u_ripples[${i}]`)!) as Float32Array));
  });
}

test('homepage has a full-width water landing without studio settings', async ({ page }) => {
  await openLanding(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ปลากระเบนตัวที่ใช่');
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
  await expect(page.getByRole('slider')).toHaveCount(0);
  await expect(page.locator('input[type=file]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'ปรับผิวน้ำ' })).toHaveCount(0);
  expect((await surface(page).boundingBox())!.width).toBeGreaterThan(1200);
  await page.screenshot({ path: 'test-results-public/water-landing-desktop.png', fullPage: false });
});

test('old Water Studio address redirects to the landing', async ({ page }) => {
  await page.goto('/water-ripple');
  await expect(page).toHaveURL(/\/$/);
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
});

test('mouse movement reaches the shader at the correct coordinates', async ({ page }) => {
  await openLanding(page);
  const b = (await surface(page).boundingBox())!;
  await page.mouse.move(b.x + b.width * .8, b.y + b.height * .3);
  await expect.poll(async () => (await gpuRipples(page)).some(r => Math.abs(r[0] - .8) < .02 && Math.abs(r[1] - .3) < .02 && Math.abs(r[3] - .45) < .01)).toBe(true);
  const before = await surface(page).locator('canvas').screenshot();
  await page.waitForTimeout(200);
  expect((await surface(page).locator('canvas').screenshot()).equals(before)).toBe(false);
});

test('click creates a stronger expanding ring at the clicked position', async ({ page }) => {
  await openLanding(page);
  const b = (await surface(page).boundingBox())!;
  await page.mouse.click(b.x + b.width * .72, b.y + b.height * .4);
  await expect.poll(async () => (await gpuRipples(page)).some(r => Math.abs(r[0] - .72) < .02 && Math.abs(r[1] - .4) < .02 && r[3] > .99)).toBe(true);
  const ring = (await gpuRipples(page)).find(r => r[3] > .99)!;
  await page.waitForTimeout(200);
  expect((await gpuRipples(page)).find(r => r[3] > .99)![2]).toBeGreaterThan(ring[2]);
});

test('collection action scrolls to the catalog and pauses offscreen rendering', async ({ page }) => {
  await openLanding(page);
  await page.getByRole('link', { name: 'เลือกชมปลาของเรา', exact: true }).click();
  await expect(page).toHaveURL(/#collection$/);
  await expect(page.getByRole('heading', { name: 'เลือกตัวที่ถูกใจ', exact: true })).toBeVisible();
  await page.evaluate(() => window.scrollBy({ top: 80, behavior: 'instant' }));
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
});

test('reduced motion accepts explicit interaction without changing device preferences', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLanding(page);
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  const b = (await surface(page).boundingBox())!;
  await page.mouse.click(b.x + b.width * .8, b.y + b.height * .3);
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await page.getByRole('button', { name: 'พักแอนิเมชัน', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  await page.getByRole('button', { name: 'เปิดแอนิเมชัน', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
});

test('keyboard users can start reduced-motion playback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLanding(page);
  const play = page.getByRole('button', { name: 'เล่นเอฟเฟกต์น้ำ', exact: true });
  await play.focus(); await page.keyboard.press('Enter');
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
  await expect(play).toHaveCount(0);
});

test('without WebGL the landing keeps its image and catalog action', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: function (kind: string, ...args: unknown[]) {
      return kind === 'webgl' ? null : Reflect.apply(original, this, [kind, ...args]);
    } });
  });
  await page.goto('/');
  await expect(surface(page)).toHaveAttribute('data-renderer', 'static');
  expect(await surface(page).locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.getByRole('link', { name: 'เลือกชมปลาของเรา', exact: true }).click();
  await expect(page).toHaveURL(/#collection$/);
});

test('WebGL restoration recreates the interactive surface without runtime errors', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await openLanding(page);
  const supported = await surface(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const extension = canvas.getContext('webgl')?.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    extension.loseContext(); setTimeout(() => extension.restoreContext(), 1200); return true;
  });
  test.skip(!supported, 'Browser has no context-loss test extension');
  await expect(surface(page)).toHaveAttribute('data-renderer', 'static');
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
  const b = (await surface(page).boundingBox())!;
  await page.mouse.click(b.x + b.width * .8, b.y + b.height * .3);
  await expect.poll(async () => (await gpuRipples(page)).some(r => r[3] > .99)).toBe(true);
  expect(errors).toEqual([]);
});

test.describe('mobile landing', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('touch creates ripples without overflow and preserves catalog scrolling', async ({ page }) => {
    await openLanding(page);
    const b = (await surface(page).boundingBox())!;
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.touchscreen.tap(b.x + b.width * .8, b.y + b.height * .25);
    await expect.poll(async () => (await gpuRipples(page)).some(r => Math.abs(r[0] - .8) < .03 && r[3] > .99)).toBe(true);
    await page.screenshot({ path: 'test-results-public/water-landing-mobile.png', fullPage: false });
    await page.getByRole('link', { name: 'เลือกชมปลาของเรา', exact: true }).click();
    await expect(page).toHaveURL(/#collection$/);
    await page.evaluate(() => window.scrollBy({ top: 80, behavior: 'instant' }));
    await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  });
});
