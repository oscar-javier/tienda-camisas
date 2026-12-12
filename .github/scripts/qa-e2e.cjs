"use strict";

const { chromium } = require("playwright");

const baseUrl = process.env.QA_BASE_URL || "http://127.0.0.1:4173";

async function llenarAccesoRestringido(page, email, password) {
  const form = page.locator('form[data-form="restrictedAccess"]');
  await form.waitFor({ state: "visible", timeout: 30000 });
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(password);
  await form.locator('button[type="submit"]').click();
}

async function importarJson(page, nombre, datos) {
  await page.locator('input[data-in="import"]').setInputFiles({
    name: nombre,
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(datos)),
  });
  await page.locator(".toast.err").filter({ hasText: "Archivo no válido" }).last().waitFor({ timeout: 10000 });
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto(baseUrl + "/#shop", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => Boolean(window.__EstampaQA), null, { timeout: 30000 });
    if (await page.evaluate(() => Boolean(document.querySelector('script[src="/js/qa.js"]')))) {
      throw new Error("The QA suite was loaded on the public shop route.");
    }
    if (await page.evaluate(() => window.__EstampaQA.obtenerDb()) !== null) {
      throw new Error("The QA bridge exposed the database on the public shop route.");
    }

    await page.goto(baseUrl + "/#admin", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => window.__EstampaQA && document.querySelector('form[data-form="restrictedAccess"]'),
      null,
      { timeout: 30000 },
    );
    await page.evaluate(() => {
      const admin = window.__EstampaQA.obtenerDb().users.find((user) => user.role === "admin");
      admin.email = "admin@estampahn.hn";
      window.__EstampaQA.save();
      window.location.hash = "#shop";
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => {
        const db = JSON.parse(localStorage.getItem("estampa_hn_db_v1") || "null");
        return (
          db &&
          db.users.some((user) => user.email === "admin@estampa.hn") &&
          !db.users.some((user) => user.email === "admin@estampahn.hn") &&
          window.__EstampaQA.obtenerDb() === null
        );
      },
      null,
      { timeout: 30000 },
    );

    await page.goto(baseUrl + "/#tester", { waitUntil: "domcontentloaded" });
    const accessForm = page.locator('form[data-form="restrictedAccess"]');
    await accessForm.waitFor({ state: "visible", timeout: 30000 });
    await llenarAccesoRestringido(page, "tester@estampa.hn", "Tester1234!");

    await page.getByRole("heading", { name: "🧪 Panel de pruebas (QA)" }).waitFor({ timeout: 30000 });
    if (await page.evaluate(() => Boolean(document.querySelector('script[src="/js/qa.js"]')))) {
      throw new Error("The QA suite loaded before the user invoked it.");
    }
    await page.locator('button[data-act="runAll"]').click();
    await page.waitForFunction(
      () => {
        const qa = window.__EstampaQA;
        return (
          qa &&
          !qa.S.qaRunning &&
          Object.keys(qa.S.qa).length === 10 &&
          Boolean(document.querySelector('script[src="/js/qa.js"]'))
        );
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

    await page.goto(baseUrl + "/#entrar", { waitUntil: "domcontentloaded" });
    const loginForm = page.locator('form[data-form="login"]');
    await loginForm.waitFor({ state: "visible", timeout: 30000 });
    await loginForm.locator('input[name="email"]').fill("cliente@estampahn.hn");
    await loginForm.locator('input[name="password"]').fill("Cliente1234!");
    await loginForm.locator('button[type="submit"]').click();
    await page.getByRole("heading", { name: "Hola, Cliente" }).waitFor({ timeout: 30000 });

    await page.goto(baseUrl + "/#admin", { waitUntil: "domcontentloaded" });
    await llenarAccesoRestringido(page, "cliente@estampahn.hn", "Cliente1234!");
    await page.getByText("Acceso denegado: se requieren permisos de administrador", { exact: true }).waitFor({
      timeout: 30000,
    });
    if (await page.getByRole("heading", { name: "Panel de administración" }).count()) {
      throw new Error("A client account reached the administrator panel.");
    }
    if (await page.evaluate(() => window.__EstampaQA.user() !== null)) {
      throw new Error("The client session was not closed after privileged access was denied.");
    }

    await page.goto(baseUrl + "/#admin", { waitUntil: "domcontentloaded" });
    await llenarAccesoRestringido(page, "admin@estampa.hn", "Admin1234!");
    await page.getByRole("heading", { name: "Panel de administración" }).waitFor({ timeout: 30000 });

    await page.goto(baseUrl + "/#tester", { waitUntil: "domcontentloaded" });
    await llenarAccesoRestringido(page, "tester@estampa.hn", "Tester1234!");
    await page.getByRole("heading", { name: "🧪 Panel de pruebas (QA)" }).waitFor({ timeout: 30000 });
    const dbBeforeImport = await page.evaluate(() => {
      const db = window.__EstampaQA.obtenerDb();
      return { users: db.users.length, products: db.products.length, orders: db.orders.length };
    });
    const estructuraIncompleta = { users: [], products: [], orders: [], cart: [], settings: {} };
    await importarJson(page, "faltan-arreglos.json", estructuraIncompleta);
    await importarJson(page, "usuario-sin-id.json", {
      ...estructuraIncompleta,
      coupons: [],
      mails: [],
      users: [{}],
    });
    const dbAfterImport = await page.evaluate(() => {
      const db = window.__EstampaQA.obtenerDb();
      return { users: db.users.length, products: db.products.length, orders: db.orders.length };
    });
    if (JSON.stringify(dbAfterImport) !== JSON.stringify(dbBeforeImport)) {
      throw new Error("Invalid imported JSON changed the current database.");
    }

    await page.evaluate(() => {
      window.__EstampaQA.logout();
      localStorage.setItem("estampa_hn_db_v1", "{corrupto");
      window.location.hash = "#tester";
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    try {
      await page.waitForFunction(
        () => {
          const qa = window.__EstampaQA;
          const db = qa && qa.obtenerDb();
          return (
            db &&
            db.products.length >= 16 &&
            db.users.some((user) => user.email === "cliente@estampahn.hn") &&
            document.querySelector('form[data-form="restrictedAccess"]')
          );
        },
        null,
        { timeout: 15000 },
      );
    } catch (err) {
      const diag = await page.evaluate(() => {
        const qa = window.__EstampaQA;
        const db = qa && qa.obtenerDb();
        return {
          hash: window.location.hash,
          hasQA: Boolean(qa),
          hasDb: Boolean(db),
          productsLen: db && Array.isArray(db.products) ? db.products.length : null,
          users: db && Array.isArray(db.users) ? db.users.map((u) => u.email) : null,
          hasForm: Boolean(document.querySelector('form[data-form="restrictedAccess"]')),
          bodySnippet: document.body ? document.body.innerText.slice(0, 200) : "",
        };
      });
      throw new Error("Reload diag: " + JSON.stringify(diag) + " | pageErrors: " + JSON.stringify(pageErrors));
    }

    if (pageErrors.length) {
      throw new Error("Browser page errors during QA, access checks, or storage recovery: " + pageErrors.join("; "));
    }
    console.log("Additional E2E checks passed: client denied, admin authorized, invalid imports rejected, corrupt storage recovered.");
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
