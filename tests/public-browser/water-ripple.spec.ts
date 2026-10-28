import { test, expect, type Page } from '@playwright/test';

const surface = (page: Page) => page.locator('[data-renderer]');
async function openStudio(page: Page) {
  await page.goto('/water-ripple');
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
}

async function centerPixel(page: Page) {
  return surface(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => new Promise<number[]>(resolve => {
    requestAnimationFrame(() => {
      const gl = canvas.getContext('webgl')!;
      const color = new Uint8Array(4);
      gl.readPixels(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, color);
      resolve(Array.from(color));
    });
  }));
}

test('the default SVG image reaches the GPU texture, not just the water lighting', async ({ page }) => {
  await openStudio(page);
  for (const name of ['แสงสะท้อน', 'ระลอกบนผิวน้ำ', 'การบิดภาพใต้น้ำ']) await page.getByRole('slider', { name }).fill('0');
  const actual = await centerPixel(page);
  expect(actual[3]).toBeGreaterThan(240);
  // With all lighting/distortion off, the purple illustration must still be
  // visible. An empty SVG texture instead returns opaque black here.
  expect(actual[0]).toBeGreaterThan(20);
  expect(actual[1]).toBeGreaterThan(20);
  expect(actual[2]).toBeGreaterThan(80);
});

test('water animation renders, pauses, reacts to controls and resumes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await openStudio(page);
  const canvas = surface(page).locator('canvas');
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
  const first = await canvas.screenshot();
  await page.waitForTimeout(200);
  expect((await canvas.screenshot()).equals(first)).toBe(false);
  await page.getByRole('button', { name: 'หยุดภาพ', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  const frozen = await canvas.screenshot();
  await page.waitForTimeout(250);
  expect((await canvas.screenshot()).equals(frozen)).toBe(true);
  await page.getByRole('slider', { name: 'โทนสีฟ้า' }).fill('0.9');
  await expect(page.getByRole('slider', { name: 'โทนสีฟ้า' })).toHaveValue('0.9');
  await page.getByRole('slider', { name: 'แสงสะท้อน' }).fill('0.45');
  expect((await canvas.screenshot()).equals(frozen)).toBe(false);
  await page.getByRole('button', { name: 'เล่นต่อ', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
  expect(errors).toEqual([]);
  await page.screenshot({ path: 'test-results-public/water-ripple-desktop.png', fullPage: true });
});

test('presets change the source and reset restores image and all controls', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Pearl', exact: true }).click();
  await expect(page.getByRole('img', { name: 'ภาพระลอกน้ำ ลายมุก', exact: true })).toBeVisible();
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
  await page.getByRole('slider', { name: 'ความถี่ของคลื่น' }).fill('12');
  await page.getByRole('button', { name: 'หยุดภาพ', exact: true }).click();
  await page.getByRole('button', { name: 'คืนค่าเริ่มต้น', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ocean', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('slider', { name: 'ความถี่ของคลื่น' })).toHaveValue('7');
  await expect(page.getByRole('slider', { name: 'แสงสะท้อน' })).toHaveValue('0.15');
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
});

test('local image selection changes the texture without uploading data', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', request => { if (request.method() === 'POST') writes.push(request.url()); });
  await openStudio(page);
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 160; canvas.height = 100;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#ff6333'; context.fillRect(0, 0, 160, 100);
    context.fillStyle = '#173ca2'; context.fillRect(40, 20, 80, 60);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.getByLabel('ลองภาพของคุณ', { exact: true }).setInputFiles({ name: 'reef-test.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') });
  await expect(page.getByRole('img', { name: 'ภาพระลอกน้ำ reef-test.png', exact: true })).toBeVisible();
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
  await expect(surface(page).locator('img')).toHaveAttribute('src', /^blob:/);
  for (const name of ['แสงสะท้อน', 'ระลอกบนผิวน้ำ', 'การบิดภาพใต้น้ำ']) await page.getByRole('slider', { name }).fill('0');
  const pixel = await centerPixel(page);
  expect(pixel[2]).toBeGreaterThan(130);
  expect(pixel[0]).toBeLessThan(40);
  expect(writes).toEqual([]);
});

test('invalid and oversized files are rejected without changing the selected image', async ({ page }) => {
  await openStudio(page);
  const input = page.getByLabel('ลองภาพของคุณ', { exact: true });
  await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not an image') });
  await expect(page.locator('main').getByRole('alert')).toContainText('เลือกไฟล์ JPG, PNG หรือ WebP เท่านั้น');
  await input.setInputFiles({ name: 'too-large.png', mimeType: 'image/png', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) });
  await expect(page.locator('main').getByRole('alert')).toContainText('ไม่เกิน 10 MB');
  await expect(page.getByRole('button', { name: 'Ocean', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
});

test('reduced motion and the existing website motion switch stop animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStudio(page);
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  const canvas = surface(page).locator('canvas');
  const frozen = await canvas.screenshot(); await page.waitForTimeout(200);
  expect((await canvas.screenshot()).equals(frozen)).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
  await page.getByRole('button', { name: 'พักแอนิเมชัน', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  await page.getByRole('button', { name: 'เปิดแอนิเมชัน', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
});

test('a reduced-motion user can explicitly play the preview without changing system preferences', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStudio(page);
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  await expect(surface(page).getByRole('status')).toContainText('เครื่องตั้งค่าให้ลดการเคลื่อนไหว');
  await page.getByRole('button', { name: 'เล่นเอฟเฟกต์', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
  await expect(page.getByRole('button', { name: 'หยุดภาพ', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  const frame = await surface(page).locator('canvas').screenshot();
  await page.waitForTimeout(200);
  expect((await surface(page).locator('canvas').screenshot()).equals(frame)).toBe(false);
  await page.getByRole('button', { name: 'หยุดภาพ', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  await page.getByRole('button', { name: 'เล่นต่อ', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
  await page.getByRole('button', { name: 'พักแอนิเมชัน', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  await expect(surface(page).getByRole('status')).toContainText('พักเอฟเฟกต์ทั้งเว็บไซต์');
  await page.getByRole('button', { name: 'เปิดแอนิเมชัน', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
  await page.getByRole('button', { name: 'คืนค่าเริ่มต้น', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  await expect(page.getByRole('button', { name: 'เล่นเอฟเฟกต์', exact: true })).toBeVisible();
});

test('canvas follows its mobile container without overflowing or covering controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStudio(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const box = await surface(page).boundingBox();
  expect(box!.width).toBeLessThan(390);
  expect(box!.height).toBe(390);
  await page.getByRole('slider', { name: 'การบิดภาพใต้น้ำ' }).fill('0.06');
  await expect(page.getByRole('slider', { name: 'การบิดภาพใต้น้ำ' })).toHaveValue('0.06');
  await page.screenshot({ path: 'test-results-public/water-ripple-mobile.png', fullPage: true });
  await page.getByRole('link', { name: 'เลือกชมปลาของเรา', exact: true }).scrollIntoViewIfNeeded();
  await expect(surface(page)).toHaveAttribute('data-animation', 'paused');
  await page.getByRole('heading', { level: 1 }).scrollIntoViewIfNeeded();
  await expect(surface(page)).toHaveAttribute('data-animation', 'running');
});

test('corrupt image files fail gracefully and a new preset recovers', async ({ page }) => {
  await openStudio(page);
  await page.getByLabel('ลองภาพของคุณ', { exact: true }).setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not a valid PNG') });
  await expect(surface(page)).toHaveAttribute('data-renderer', 'error');
  await expect(surface(page).getByRole('status')).toContainText('อ่านภาพนี้ไม่ได้');
  await expect(surface(page).locator('img')).toHaveAttribute('src', '/theme/ocean-scene.svg');
  await page.getByRole('button', { name: 'Motoro', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
});

test('the storefront links to Water Studio without changing the shopping flow', async ({ page }) => {
  // This page only needs catalog bootstrap data; no live backend or production writes.
  await page.route('**/api/store', route => route.fulfill({ json: {
    user: null, catalog: [], species: [], cart: [], orders: [], notifications: [], schedule: [],
    inventory: [], audit: [], report: null, work_queue: null, local_demo: false,
    settings: { shop_name: 'Ray Atelier', shop_description: 'เลือกรายตัว ดูแลทุกขั้นตอน', accepting_orders: false },
  } }));
  await page.goto('/');
  await page.getByRole('link', { name: 'ลองภาพระลอกน้ำ', exact: true }).click();
  await expect(page).toHaveURL(/\/water-ripple$/);
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
});

test('WebGL-unavailable devices get a usable static preview', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: function (kind: string, ...args: unknown[]) {
      return kind === 'webgl' ? null : Reflect.apply(original, this, [kind, ...args]);
    } });
  });
  await page.goto('/water-ripple');
  await expect(surface(page)).toHaveAttribute('data-renderer', 'static');
  await expect(surface(page).getByRole('status')).toContainText('อุปกรณ์นี้แสดงภาพนิ่ง');
  await page.getByRole('button', { name: 'Motoro', exact: true }).click();
  await expect(page.getByRole('img', { name: 'ภาพระลอกน้ำ ลายวงกลม', exact: true })).toBeVisible();
  expect(await surface(page).locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
});

test('a lost WebGL context recovers and remounting remains usable', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await openStudio(page);
  const supported = await surface(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const extension = canvas.getContext('webgl')?.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    extension.loseContext(); setTimeout(() => extension.restoreContext(), 1500); return true;
  });
  test.skip(!supported, 'Browser does not expose the context-loss test extension');
  await expect(surface(page)).toHaveAttribute('data-renderer', 'static');
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
  await page.goto('/login');
  await openStudio(page);
  await page.getByRole('button', { name: 'Pearl', exact: true }).click();
  await expect(surface(page)).toHaveAttribute('data-renderer', 'webgl');
  expect(errors).toEqual([]);
});
