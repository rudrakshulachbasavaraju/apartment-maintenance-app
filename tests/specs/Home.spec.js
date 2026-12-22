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

test('paying a flat in full updates its status and the summary', async ({ homePage }) => {
  await homePage.pay('101');

  await expect(homePage.status('101')).toHaveText('Paid');
  await expect(homePage.collected).toHaveText('₹1,000');
  await expect(homePage.pending).toHaveText('₹39,000');
});

test('paying flat no 102 in partially paid', async ({ homePage }) => {
    
    await homePage.pay('102', 400);
    const status = await homePage.status('102').textContent();
    console.log(`Status for flat 102: ${status}`);
    await expect(homePage.status('102')).toHaveText('Partial');
    await expect(homePage.pending).toHaveText('₹39,600');
    const pendingText = await homePage.pending.textContent();
    console.log(`Pending text: ${pendingText}`);
});
