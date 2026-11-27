import { test as base, expect } from "@playwright/test";
const test = base.extend<{ monitor: void }>({
  monitor: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
test("all sidebar destinations render, light and dark persist", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Workspace overview" }),
  ).toBeVisible();
  const links = await page
    .locator("nav a")
    .evaluateAll((nodes) =>
      nodes.map((a) => ({
        url: a.getAttribute("href")!,
        title: a.textContent!,
      })),
    );
  expect(links).toHaveLength(13);
  for (const { url, title } of links) {
    await page.locator("nav a").filter({ hasText: title }).click();
    await expect(page).toHaveURL(new RegExp(url + "$"));
    await expect(page.locator("main h1").first()).toBeVisible();
  }
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await page.reload();
  await expect(page.locator(".shell")).toHaveClass(/dark/);
});
test("worker optimization, scenario comparison and saved history", async ({
  page,
}) => {
  await page.goto("/optimizer");
  await page.getByRole("button", { name: "Optimize budget" }).click();
  await expect(
    page.getByRole("heading", { name: "Allocation recommendations" }),
  ).toBeVisible();
  await page
    .getByLabel("Algorithm", { exact: true })
    .selectOption("Dynamic programming");
  await page.getByRole("button", { name: "Optimize budget" }).click();
  await expect(
    page.getByRole("heading", { name: "Allocation recommendations" }),
  ).toBeVisible();
  await page.goto("/simulator");
  await page.getByRole("button", { name: "Compare scenarios" }).click();
  await expect(
    page.getByRole("heading", { name: "Scenario comparison" }),
  ).toBeVisible();
  await page.goto("/history");
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await page.reload();
  await expect(page.locator("tbody tr")).toHaveCount(4);
});
test("import, edit, export, delete and restore", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/datasets");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "example.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "Campaign_ID,Company,Clicks\nA,Acme,10\nA,Duplicate,20",
      ),
    });
  await expect(
    page.getByRole("heading", { name: "Map columns" }),
  ).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Import dataset" }).click();
  await expect(page.getByText(/1 imported/)).toBeVisible();
  await page.goto("/campaigns");
  await page.getByRole("button", { name: "View", exact: true }).click();
  await page.getByRole("button", { name: "Edit campaign" }).click();
  await page.getByLabel("name", { exact: true }).fill("Measured example");
  await page.getByRole("button", { name: "Save campaign" }).click();
  await expect(
    page.getByText("Measured example", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Measured example", { exact: true }),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("campaigns.csv");
  await page.getByRole("button", { name: "View", exact: true }).click();
  await page.getByRole("button", { name: "Delete campaign" }).click();
  await expect(page.getByText("No matching records.")).toBeVisible();
  await page.goto("/datasets");
  await page.getByRole("button", { name: "Restore demo" }).click();
  await expect(page.getByText(/60 campaigns/)).toBeVisible();
});
test("ranking benchmark and visualizer execute", async ({ page }) => {
  await page.goto("/ranking");
  await page.getByRole("button", { name: "Rank campaigns" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(10);
  await page.goto("/algorithm-lab");
  await page.getByRole("button", { name: "Run ranking benchmark" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await page.goto("/visualizer");
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect(page.getByText("Enqueue 7")).toBeVisible();
  await page.goto("/reports");
  await page
    .getByLabel("Report", { exact: true })
    .selectOption("Algorithm comparison");
  await expect(page.locator("tbody tr")).toHaveCount(4);
});
test("mobile layout and navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Workspace overview" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page
    .getByRole("link", { name: "Budget optimizer", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Budget optimizer" }),
  ).toBeVisible();
});
test("large CSV is processed by a worker and persists after refresh", async ({
  page,
}) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/datasets");
  const records = Array.from(
    { length: 200000 },
    (_, i) => "C-" + i + ",Paid search," + (100 + (i % 20)),
  ).join("\n");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "large.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("Campaign_ID,Channel_Used,Clicks\n" + records),
    });
  await page.getByRole("button", { name: "Import dataset" }).click();
  await expect(page.getByText(/2,00,000 imported/)).toBeVisible({
    timeout: 60000,
  });
  await page.reload();
  await expect(page.getByText(/2,00,000 campaigns/)).toBeVisible();
});
test("create a campaign, find its ID and catch an invalid allocation unit", async ({
  page,
}) => {
  await page.goto("/campaigns");
  await page.getByRole("button", { name: "Add campaign" }).click();
  await page.getByLabel("id *", { exact: true }).fill("VIVA-101");
  await page.getByLabel("name", { exact: true }).fill("Project demo");
  await page.getByRole("button", { name: "Save campaign" }).click();
  await page.getByPlaceholder("Name, ID or company").fill("VIVA-101");
  await expect(page.getByRole("cell", { name: "Project demo" })).toBeVisible();
  await page.goto("/optimizer");
  await page.getByLabel("Allocation unit (₹)").fill("0");
  await page.getByRole("button", { name: "Optimize budget" }).click();
  await expect(page.getByText(/Use whole rupee limits/)).toBeVisible();
});
