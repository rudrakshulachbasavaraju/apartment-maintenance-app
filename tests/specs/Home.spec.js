// const {test, expect} = require('@playwright/test');
// const {LoginPage}  = require("../pages/LoginPage");
// const {HomePage}  = require("../pages/HomePage");

// test.beforeEach(async ({ page }) => {
//     const loginPage = new LoginPage(page);
//     await loginPage.goTo();
//     await loginPage.login('Rajesh', 'Rajesh123');
// });

// test('paying flat no 101 in full marks it paid', async ({ page }) => {
//     const homePage = new HomePage(page);
//     await homePage.goto();
//     await homePage.pay('101');
//     const status = await homePage.status('101').textContent();
//     expect(status).toBe('Paid');
//     await expect(homePage.collected).toHaveText('₹1,000');

// });

// test('paying flat no 102 in partially paid', async ({ page }) => {
//     const homePage = new HomePage(page);
//     await homePage.goto();
//     await homePage.pay('102', 400);
//     const status = await homePage.status('102').textContent();
//     console.log(`Status for flat 102: ${status}`);
//      await expect(homePage.status('102')).toHaveText('Partial');
//     await expect(homePage.pending).toHaveText('₹39,600');
//     const pendingText = await homePage.pending.textContent();
//     console.log(`Pending text: ${pendingText}`);
// });




const { test, expect } = require('../fixtures');

// Payments are made on the Flats page; the totals are on the summary page (home.html).

test('the menu opens each page', async ({ homePage, page }) => {
  await homePage.flatsLink.click();
  await expect(page).toHaveURL(/flats\.html$/);
  await expect(page.getByRole('heading', { name: /Flats/ })).toBeVisible();

  await homePage.expensesLink.click();
  await expect(page).toHaveURL(/expenses\.html$/);
  await expect(page.getByRole('heading', { name: 'Expenditure' })).toBeVisible();

  await homePage.summaryLink.click();
  await expect(page).toHaveURL(/home\.html$/);
  await expect(page.getByRole('heading', { name: 'Monthly summary' })).toBeVisible();
});

test('paying a flat in full updates its status and the summary', async ({ homePage, flatsPage }) => {
  await homePage.flatsLink.click();
  await flatsPage.pay('101');
  await expect(flatsPage.status('101')).toHaveText('Paid');

  await homePage.summaryLink.click();
  await expect(homePage.collected).toHaveText('₹1,000');
  await expect(homePage.pending).toHaveText('₹39,000');
});

test('only full payments can be made', async ({ page, homePage, flatsPage }) => {
    await homePage.flatsLink.click();
    await expect(flatsPage.rows).toHaveCount(40);
    await expect(page.getByLabel(/Amount to pay/)).toHaveCount(0);
    await expect(flatsPage.filter.getByRole('option')).toHaveText(['All flats', 'Unpaid only', 'Paid only']);
});

test('an older partial payment is kept and Pay clears the rest', async ({ page, homePage, flatsPage }) => {
    await page.evaluate(() => {
        state.payments[todayMonth()] = { 102: { due: 1000, items: [{ amt: 400, date: todayStr() }] } };
        save();
    });
    await homePage.flatsLink.click();
    await expect(flatsPage.status('102')).toHaveText('Partial');
    await flatsPage.filter.selectOption('unpaid');
    await expect(flatsPage.rows).toHaveCount(40);

    await flatsPage.pay('102');
    await expect(flatsPage.rows).toHaveCount(39);
    await flatsPage.filter.selectOption('paid');
    await expect(flatsPage.rows).toHaveCount(1);
    await expect(flatsPage.status('102')).toHaveText('Paid');

    await homePage.summaryLink.click();
    await expect(homePage.collected).toHaveText('₹1,000');
});

test('the menu shows Monthly summary last', async ({ page, homePage }) => {
  await expect(page.getByRole('navigation', { name: 'Pages' }).getByRole('link'))
    .toHaveText(['Flats', 'Expenditure', 'Monthly summary']);
});

test('a payment records the date it was paid', async ({ homePage, flatsPage }) => {
  await homePage.flatsLink.click();
  await flatsPage.pay('103', '2025-01-15');

  await expect(flatsPage.status('103')).toHaveText('Paid');
  await expect(flatsPage.paidOn('103')).toHaveText('15 Jan 2025');
});

test('the print report has flats, expenditure and summary', async ({ page, homePage, flatsPage }) => {
  await homePage.flatsLink.click();
  await flatsPage.pay('101');

  // Don't open the real print dialog during the test
  await page.addInitScript(() => { window.print = () => {}; });
  await page.getByRole('link', { name: '🖨 Print report' }).click();
  const report = page;

  await expect(report).toHaveURL(/print\.html$/);
  await expect(report.getByRole('heading', { level: 2 })).toHaveText(['Flats', 'Expenditure', 'Monthly summary']);
  await expect(report.locator('#r-flats tr')).toHaveCount(40);
  await expect(report.locator('#r-collected')).toHaveText('₹1,000');
  await expect(report.getByRole('heading', { name: 'Login' })).toHaveCount(0);
});
