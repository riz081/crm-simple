import { expect, test, type Cookie } from "@playwright/test";

test.use({
  launchOptions: { args: ["--use-fake-device-for-media-stream"] },
  permissions: ["camera"],
  viewport: { width: 390, height: 844 },
});

let cookies: Cookie[];

test.beforeAll(async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("budi@crm.test");
  await page.getByLabel("Kata sandi").fill("Password123!");
  await page.getByRole("button", { name: "Masuk ke workspace" }).click();
  await expect(page).toHaveURL(/\/my-tasks$/);
  cookies = await context.cookies();
  await context.close();
});

test.beforeEach(async ({ context }) => {
  await context.addCookies(cookies);
});

test("camera opens, captures JPEG, and releases the device after capture or cancel", async ({
  page,
}) => {
  await page.goto("/my-tasks");
  await page.getByRole("tab", { name: "Laporan", exact: false }).click();
  await page
    .getByRole("button", { name: "Ambil foto kamera", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Kamera perangkat" });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("button", { name: "Jepret foto" })).toBeEnabled();
  const stream = await page
    .getByLabel("Preview kamera")
    .evaluateHandle(
      (element) => (element as HTMLVideoElement).srcObject as MediaStream,
    );
  expect(await stream.evaluate((media) => media.getVideoTracks().length)).toBe(
    1,
  );
  expect(await stream.evaluate((media) => media.getAudioTracks().length)).toBe(
    0,
  );
  await page.getByRole("button", { name: "Jepret foto" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/kamera-\d+\.jpg/)).toBeVisible();
  await expect
    .poll(() =>
      stream.evaluate((media) =>
        media.getTracks().every((track) => track.readyState === "ended"),
      ),
    )
    .toBe(true);
  await stream.dispose();

  await page
    .getByRole("button", { name: "Ambil foto kamera", exact: true })
    .click();
  await expect(page.getByRole("button", { name: "Jepret foto" })).toBeEnabled();
  const cancelled = await page
    .getByLabel("Preview kamera")
    .evaluateHandle(
      (element) => (element as HTMLVideoElement).srcObject as MediaStream,
    );
  await page.getByRole("button", { name: "Tutup kamera", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect
    .poll(() =>
      cancelled.evaluate((media) =>
        media.getTracks().every((track) => track.readyState === "ended"),
      ),
    )
    .toBe(true);
  await cancelled.dispose();
  await page.getByRole("button", { name: /^Hapus foto kamera-/ }).click();
  await expect(page.getByText(/kamera-\d+\.jpg/)).toHaveCount(0);
});

for (const scenario of [
  {
    name: "permission denied",
    exception: "NotAllowedError",
    message: "Izin kamera ditolak.",
  },
  {
    name: "device missing",
    exception: "NotFoundError",
    message: "Kamera tidak ditemukan pada perangkat ini.",
  },
  {
    name: "device busy",
    exception: "NotReadableError",
    message: "Kamera tidak dapat digunakan.",
  },
]) {
  test(`camera explains ${scenario.name} without opening a file picker`, async ({
    page,
  }) => {
    await page.addInitScript((exception) => {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException("Camera unavailable", exception);
      };
    }, scenario.exception);
    await page.goto("/my-tasks");
    await page.getByRole("tab", { name: "Laporan", exact: false }).click();
    await page
      .getByRole("button", { name: "Ambil foto kamera", exact: true })
      .click();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
      scenario.message,
    );
    await expect(
      page.getByRole("button", { name: "Jepret foto" }),
    ).toBeDisabled();
    await page
      .getByRole("button", { name: "Tutup kamera", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}

test("camera explains HTTPS requirement on an insecure origin", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "isSecureContext", { value: false });
  });
  await page.goto("/my-tasks");
  await page.getByRole("tab", { name: "Laporan", exact: false }).click();
  await page
    .getByRole("button", { name: "Ambil foto kamera", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Kamera memerlukan HTTPS.",
  );
  await expect(
    page.getByRole("button", { name: "Jepret foto" }),
  ).toBeDisabled();
});
