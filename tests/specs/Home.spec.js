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

test('paying flat no 102 in partially paid', async ({ homePage, flatsPage }) => {
    await homePage.flatsLink.click();
    await flatsPage.pay('102', 400);
    await expect(flatsPage.status('102')).toHaveText('Partial');

    await homePage.summaryLink.click();
    await expect(homePage.pending).toHaveText('₹39,600');
});
