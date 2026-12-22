const {test, expect} = require("@playwright/test");
const {LoginPage}  = require("../pages/LoginPage");



test('wrong password shows an error and stays on the page', async({page}) => {

const loginPage = new LoginPage(page);
await loginPage.goTo() ;
await loginPage.login('Rajesh', 'wrongpassword');

await expect(loginPage.errorMessage).toBeVisible();
await expect(loginPage.errorMessage).toHaveText('Invalid username or password.');
const currentUrl =  page.url();
console.log(`Current URL after failed login: ${currentUrl}`);
await expect(page).toHaveURL(/login/);



});

test('correct password logs in successfully', async({page}) => {

const loginPage = new LoginPage(page);
await loginPage.goTo() ;
await loginPage.login('Rajesh', 'Rajesh123');

const currentUrl =  page.url();
console.log(`Current URL after successful login: ${currentUrl}`);
await expect(page).toHaveURL(/home/);



});
