const fs = require('fs');
const { test, expect } = require('../fixtures');
const { LoginPage } = require('../pages/LoginPage');
const { UsersPage } = require('../pages/UsersPage');
const { ForgotPasswordPage } = require('../pages/ForgotPasswordPage');

// 'member1, Member 1, 101' ... spread over the 40 flats
const members = (n) => Array.from({ length: n }, (_, i) => {
  const flat = (Math.floor(i / 8) % 5 + 1) * 100 + (i % 8) + 1;
  return `member${i + 1}, Member ${i + 1}, ${flat}`;
});

test('admin creates 50 users at once and every one can sign in', async ({ homePage, page }) => {
  test.slow();
  await page.getByRole('link', { name: '👥 Users' }).click();
  const users = new UsersPage(page);
  await users.create(members(50));
  // Passwords are hashed slowly on purpose: 50 users take about 5 seconds, more on a busy PC
  await expect(users.createdHeading).toHaveText('50 user(s) created', { timeout: 30000 });
  await expect(users.createdRows).toHaveCount(50);
  await expect(users.userRows).toHaveCount(51); // 50 + the admin

  const logins = [];
  for (let i = 0; i < 50; i++) logins.push(await users.details(i));
  const failed = await page.evaluate(async (all) => {
    const results = await Promise.all(all.map((u) => Users.signIn(u.username, u.password)));
    return all.filter((u, i) => results[i]?.username !== u.username).map((u) => u.username);
  }, logins);
  expect(failed).toEqual([]);

  // The last one also signs in through the real login page
  await homePage.signOutButton.click();
  await new LoginPage(page).login(logins[49].username, logins[49].password);
  await expect(page).toHaveURL(/home\.html$/);
  await expect(page.locator('#name')).toHaveText('member50');
});

test('users can be loaded from a CSV file and their details downloaded', async ({ homePage, page }) => {
  const users = new UsersPage(page);
  await users.goto();
  await users.file.setInputFiles({
    name: 'users.csv', mimeType: 'text/csv',
    buffer: Buffer.from('username,full name,flat,password\r\nanita,Anita Rao,101,Password9\r\nvikram,Vikram Shah,,\r\n'),
  });
  await expect(page.getByText('2 user(s) in the list')).toBeVisible();
  await users.createButton.click();
  await expect(users.createdRows).toHaveCount(2);

  const downloading = page.waitForEvent('download');
  await users.downloadButton.click();
  const csv = fs.readFileSync(await (await downloading).path(), 'utf8');
  expect(csv).toContain('"anita","Anita Rao","101","Password9"');
});

test('one bad line means no users are created', async ({ homePage, page }) => {
  const users = new UsersPage(page);
  await users.goto();
  await users.create(['good.user, Good User, 101', 'ab, Too Short, 102', 'rajesh, Copy, 103', 'c.user, C User, 999']);
  await expect(users.errors).toContainText('Line 2: "ab" is not a valid username');
  await expect(users.errors).toContainText('Line 3: "rajesh" already exists');
  await expect(users.errors).toContainText('Line 4: flat "999" does not exist');
  await expect(users.userRows).toHaveCount(1);
});

test('members cannot open the users page', async ({ homePage, page }) => {
  const users = new UsersPage(page);
  await users.goto();
  await users.create(['anita, Anita Rao, 101, Password9']);
  await expect(users.createdRows).toHaveCount(1);
  await homePage.signOutButton.click();
  await new LoginPage(page).login('anita', 'Password9');
  await expect(page).toHaveURL(/home\.html$/);
  await expect(page.getByRole('link', { name: '👥 Users' })).toHaveCount(0);
  await page.goto('/users.html');
  await expect(page).toHaveURL(/home\.html$/);
});

test('forgot password: the code sets a new password and works only once', async ({ homePage, page }) => {
  const users = new UsersPage(page);
  await users.goto();
  await users.create(['anita, Anita Rao, 101, Password9']);
  await expect(users.createdRows).toHaveCount(1);
  const { code } = await users.details(0);
  await homePage.signOutButton.click();

  const login = new LoginPage(page);
  await login.forgotpassword.click();
  await expect(page).toHaveURL(/forgot-password\.html$/);
  const forgot = new ForgotPasswordPage(page);
  await forgot.reset('anita', code, 'NewPassword1');
  await expect(forgot.doneHeading).toBeVisible();

  await forgot.goto();
  await forgot.reset('anita', code, 'Another123');
  await expect(forgot.errorMessage).toHaveText('Username or recovery code is incorrect.');

  await login.goTo();
  await login.login('anita', 'Password9');
  await expect(login.errorMessage).toHaveText('Invalid username or password.');
  await login.login('anita', 'NewPassword1');
  await expect(page).toHaveURL(/home\.html$/);
});

test('forgot password: wrong code and mismatched passwords are rejected', async ({ page }) => {
  const forgot = new ForgotPasswordPage(page);
  await forgot.goto();
  await forgot.reset('Rajesh', 'AAAAA-AAAAA', 'NewPassword1');
  await expect(forgot.errorMessage).toHaveText('Username or recovery code is incorrect.');
  await forgot.reset('Rajesh', 'AAAAA-AAAAA', 'NewPassword1', 'Different1');
  await expect(forgot.errorMessage).toHaveText('The two passwords do not match.');
});

test('admin can reset their own password with a new recovery code', async ({ homePage, page }) => {
  const users = new UsersPage(page);
  await users.goto();
  await page.getByRole('button', { name: 'New recovery code for Rajesh' }).click();
  const message = page.locator('#code-message');
  await expect(message).toContainText('New recovery code for Rajesh:');
  const code = (await message.textContent()).match(/[A-Z2-9]{5}-[A-Z2-9]{5}/)[0];

  const forgot = new ForgotPasswordPage(page);
  await forgot.goto();
  await forgot.reset('Rajesh', code, 'NewPassword1');
  await expect(forgot.doneHeading).toBeVisible();

  const login = new LoginPage(page);
  await login.goTo();
  await login.login('Rajesh', 'Rajesh123');
  await expect(login.errorMessage).toHaveText('Invalid username or password.');
  await login.login('Rajesh', 'NewPassword1');
  await expect(page).toHaveURL(/home\.html$/);
});
