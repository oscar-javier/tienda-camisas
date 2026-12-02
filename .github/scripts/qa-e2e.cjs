"use strict";

const { chromium } = require("playwright");

const baseUrl = process.env.QA_BASE_URL || "http://127.0.0.1:4173";

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto(baseUrl + "/#tester", { waitUntil: "domcontentloaded" });
    const accessForm = page.locator('form[data-form="restrictedAccess"]');
    await accessForm.waitFor({ state: "visible", timeout: 30000 });
    await accessForm.locator('input[name="email"]').fill("tester@estampahn.hn");
    await accessForm.locator('input[name="password"]').fill("Tester1234!");
    await accessForm.locator('button[type="submit"]').click();

    await page.getByRole("heading", { name: "🧪 Panel de pruebas (QA)" }).waitFor({ timeout: 30000 });
    await page.locator('button[data-act="runAll"]').click();
    await page.waitForFunction(
      () => {
        const qa = window.__EstampaQA;
        return qa && !qa.S.qaRunning && Object.keys(qa.S.qa).length === 10;
      },
      null,
      { timeout: 120000 },
    );

    const result = await page.evaluate(() => {
      const groups = Object.values(window.__EstampaQA.S.qa);
      const checks = groups.flatMap((group) => group.items);
      return {
        groups: groups.length,
        passed: checks.filter((check) => check.k === "ok").length,
        failed: checks.filter((check) => check.k === "fail").length,
      };
    });

    console.log(`QA results: ${result.passed} passed, ${result.failed} failed across ${result.groups} groups.`);
    if (result.groups !== 10 || result.passed !== 87 || result.failed !== 0) {
      throw new Error(
        `Expected 10 groups, 87 passing checks, and 0 failures; got ${result.groups} groups, ${result.passed} passing, ${result.failed} failures.`,
      );
    }
    if (pageErrors.length) {
      throw new Error("Browser page errors: " + pageErrors.join("; "));
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
