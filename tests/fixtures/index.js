const base = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { HomePage } = require('../pages/HomePage');

const test = base.test.extend({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  homePage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.goTo();
    await loginPage.login('Rajesh', 'Rajesh123');
    await base.expect(page).toHaveURL(/home\.html$/);
    await use(new HomePage(page));
  },
});

module.exports = { test, expect: base.expect };



