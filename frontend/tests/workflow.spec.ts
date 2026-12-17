import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { readFile } from "node:fs/promises";

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi").fill("Password123!");
  await page.getByRole("button", { name: "Masuk ke workspace" }).click();
  await expect(
    page.getByRole("button", { name: "Keluar", exact: true }),
  ).toBeVisible();
}

test("anonymous routes redirect to login", async ({ page }) => {
  for (const route of [
    "/dashboard",
    "/projects",
    "/projects/new",
    "/my-tasks",
  ]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Selamat datang kembali" }),
    ).toBeVisible();
  }
});

test("admin → assignment → mobile report/photos → dashboard → CRUD cleanup", async ({
  page,
  browser,
}, testInfo) => {
  const projectName = `E2E Pemasangan ${Date.now()}`;
  const taskName = `Dokumentasikan pemasangan E2E ${Date.now()}`;
  let projectId: string | undefined;
  const baseURL = process.env.E2E_BASE_URL || "http://localhost:3000";
  const fieldContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    baseURL,
  });
  try {
    await login(page, "admin@crm.test");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: "Dashboard proyek" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Buat proyek" }).click();
    await page.getByLabel("Nama proyek", { exact: true }).fill(projectName);
    await page.getByLabel("Nama pelanggan").fill("PT Pengujian");
    await page.getByLabel("Nilai proyek").fill("25000000.50");
    await page
      .getByLabel("Lokasi", { exact: true })
      .fill("Lokasi pengujian Jakarta");
    await page.getByLabel("Target selesai").fill("2020-01-01");
    await page
      .getByRole("button", { name: "Buat proyek", exact: true })
      .click();
    await expect(page).toHaveURL(/\/projects\/\d+$/);
    projectId = page.url().split("/").pop()!;
    await expect(
      page.getByRole("heading", { name: projectName, exact: true }),
    ).toBeVisible();
    for (const stage of [
      "Survei",
      "Produksi",
      "Kirim",
      "Pasang",
      "Serah terima",
    ]) {
      await expect(
        page.getByRole("heading", { name: stage, exact: true }),
      ).toBeVisible();
    }
    await expect(page.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    await expect(
      page.getByText("Belum ada laporan lapangan", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "＋ Tugas", exact: true })
      .first()
      .click();
    await page.getByLabel("Judul tugas").fill(taskName);
    await page
      .getByLabel("Deskripsi", { exact: true })
      .fill("Catat progres dan foto hasil pemasangan.");
    await page
      .getByRole("combobox", { name: "PIC", exact: true })
      .selectOption({ label: "Budi Santoso" });
    await page.getByLabel("Tenggat", { exact: true }).fill("2020-01-01");
    await page.getByRole("button", { name: "Simpan tugas" }).click();
    await expect(page.getByText(taskName, { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "Ubah proyek", exact: true })
      .click();
    await page.getByLabel("Nama pelanggan").fill("PT Pengujian Revisi");
    await page.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(
      page.getByText("PT Pengujian Revisi", { exact: true }),
    ).toBeVisible();

    const mobile = await fieldContext.newPage();
    await login(mobile, "budi@crm.test");
    await expect(mobile).toHaveURL(/\/my-tasks$/);
    await expect(
      mobile.getByRole("heading", { name: taskName, exact: true }),
    ).toBeVisible();
    const cookies = await fieldContext.cookies();
    expect(
      cookies.find((cookie) => cookie.name === "crm_simple_session")?.httpOnly,
    ).toBe(true);
    expect(await mobile.evaluate(() => localStorage.length)).toBe(0);
    await mobile
      .getByLabel(`Status ${taskName}`, { exact: true })
      .selectOption("done");
    await expect(
      mobile.getByLabel(`Status ${taskName}`, { exact: true }),
    ).toHaveValue("done");
    await mobile.getByRole("tab", { name: "Laporan", exact: false }).click();
    await mobile
      .getByRole("combobox", { name: "Proyek laporan", exact: true })
      .selectOption(projectId);
    await mobile
      .getByLabel("Tugas terkait")
      .selectOption({ label: `Survei · ${taskName}` });
    await mobile
      .getByLabel("Catatan progres")
      .fill("Pemasangan E2E selesai, dokumentasi terlampir.");
    const image = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAAU0lEQVRoge3PQQ3AIADAQOCFR8RgfSJ4XJb0FLRz3zP+bOmAVw1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgf37MBQgzEQ1AAAAAASUVORK5CYII=",
      "base64",
    );
    await mobile.getByLabel("Pilih foto galeri").setInputFiles([
      { name: "hasil-depan.png", mimeType: "image/png", buffer: image },
      { name: "hasil-samping.png", mimeType: "image/png", buffer: image },
    ]);
    await mobile.getByRole("button", { name: "Kirim laporan harian" }).click();
    await expect(
      mobile.getByText("Laporan berhasil dikirim. Foto sudah tersimpan."),
    ).toBeVisible();
    await expect(
      mobile.getByText("Pemasangan E2E selesai, dokumentasi terlampir.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      mobile.getByRole("img", { name: "hasil-depan.png", exact: true }),
    ).toBeVisible();
    expect(
      await mobile.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await mobile.screenshot({
      path: testInfo.outputPath("mobile.png"),
      fullPage: true,
    });
    if (process.env.E2E_RESTART === "1") {
      execFileSync(
        "docker",
        [
          "compose",
          "-p",
          process.env.E2E_COMPOSE_PROJECT || "crm-simple",
          "restart",
          "db",
          "backend",
          "frontend",
        ],
        { cwd: path.resolve(process.cwd(), ".."), timeout: 30000 },
      );
      await expect
        .poll(
          async () => {
            try {
              return (
                await fieldContext.request.get(`${baseURL}/api/me`, {
                  headers: { Origin: baseURL, Accept: "application/json" },
                  timeout: 3000,
                })
              ).status();
            } catch {
              return 0;
            }
          },
          { timeout: 30000 },
        )
        .toBe(200);
      await mobile.reload();
      await expect(mobile).toHaveURL(/\/my-tasks$/);
      await mobile.getByRole("tab", { name: "Laporan", exact: false }).click();
      await mobile
        .getByRole("combobox", { name: "Proyek laporan", exact: true })
        .selectOption(projectId);
      await expect(
        mobile.getByRole("img", { name: "hasil-depan.png", exact: true }),
      ).toBeVisible();
    }
    await mobile.goto("/dashboard");
    await expect(mobile).toHaveURL(/\/my-tasks$/);
    const forbidden = await fieldContext.request.get("/api/dashboard", {
      headers: { Origin: baseURL, Accept: "application/json" },
    });
    expect(forbidden.status()).toBe(403);
    await mobile.getByRole("button", { name: "Keluar", exact: true }).click();
    await expect(mobile).toHaveURL(/\/login$/);

    await page.reload();
    await expect(page.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
    await expect(
      page.getByText("Pemasangan E2E selesai, dokumentasi terlampir.", {
        exact: true,
      }),
    ).toBeVisible();
    const photo = page.getByRole("img", {
      name: "hasil-depan.png",
      exact: true,
    });
    await expect(photo).toBeVisible();
    await photo.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        photo.evaluate((element) => (element as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    await page.screenshot({
      path: testInfo.outputPath("project.png"),
      fullPage: true,
    });
    await page.getByRole("link", { name: "Dashboard", exact: true }).click();
    await expect(
      page.getByRole("link").filter({ hasText: `${projectName} →` }),
    ).toBeVisible();
    await page.goto(`/projects/${projectId}`);
    await page
      .getByRole("button", { name: "Ubah", exact: true })
      .first()
      .click();
    await page.getByLabel("Judul tugas").fill(`${taskName} revisi`);
    await page.getByRole("button", { name: "Simpan tugas" }).click();
    await expect(
      page.getByText(`${taskName} revisi`, { exact: true }).first(),
    ).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByRole("button", { name: "Hapus", exact: true })
      .first()
      .click();
    await expect(page.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    await expect(
      page.getByText("Pemasangan E2E selesai, dokumentasi terlampir.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Timeline tahapan proyek" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "＋ Tugas", exact: true })
      .last()
      .click();
    await page.getByLabel("Judul tugas").fill(`Serah terima ${projectName}`);
    await page
      .getByRole("combobox", { name: "PIC", exact: true })
      .selectOption({ label: "Budi Santoso" });
    await page.getByLabel("Tenggat", { exact: true }).fill("2020-01-01");
    await page
      .getByRole("combobox", { name: "Status", exact: true })
      .selectOption("done");
    await page.getByRole("button", { name: "Simpan tugas" }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "PDF serah terima" }).click();
    const download = await downloadPromise;
    const pdfPath = testInfo.outputPath("handover.pdf");
    await download.saveAs(pdfPath);
    const pdf = await readFile(pdfPath);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.toString("latin1")).toContain("/Subtype /Image");
    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByRole("button", { name: "Hapus proyek", exact: true })
      .click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByText(projectName, { exact: true })).toHaveCount(0);
    projectId = undefined;
  } finally {
    if (projectId) {
      await page
        .evaluate(async (id) => {
          const token =
            document.cookie
              .split("; ")
              .find((part) => part.startsWith("XSRF-TOKEN="))
              ?.slice(11) || "";
          await fetch(`/api/projects/${id}`, {
            method: "DELETE",
            headers: {
              Accept: "application/json",
              "X-XSRF-TOKEN": decodeURIComponent(token),
            },
          });
        }, projectId)
        .catch(() => {});
    }
    await fieldContext.close();
  }
});
