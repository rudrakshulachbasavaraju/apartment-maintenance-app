const { test, expect } = require('../fixtures');
const { LoginPage } = require('../pages/LoginPage');
const { UsersPage } = require('../pages/UsersPage');

const signInAs = async (page, username) => {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await new LoginPage(page).login(username, 'Password9');
  await expect(page).toHaveURL(/home\.html$/);
};

test('members can view everything but change nothing', async ({ homePage, flatsPage, page }) => {
  // The admin adds one owner, one payment and one expense
  await flatsPage.goto();
  await page.getByLabel('Owner of flat 101').fill('Anita Rao');
  await page.getByLabel('Phone of flat 101').fill('9876543210');
  await flatsPage.pay('101', 400);
  await expect(flatsPage.status('101')).toHaveText('Partial');
  await page.goto('/expenses.html');
  await page.getByLabel('Amount (₹)').fill('250');
  await page.getByRole('button', { name: 'Add expense' }).click();
  await expect(page.locator('#exp-total')).toHaveText('₹250');
  const users = new UsersPage(page);
  await users.goto();
  await users.create(['anita, Anita Rao, 101, Password9']);
  await expect(users.createdRows).toHaveCount(1);

  await signInAs(page, 'anita');
  await expect(page.getByText('View only')).toBeVisible();
  await expect(homePage.collected).toHaveText('₹400');
  const fee = page.getByLabel('Maintenance per flat (₹)');
  await expect(fee).toHaveValue('1000');
  await expect(fee).toBeDisabled();

  await homePage.flatsLink.click();
  await expect(flatsPage.rows).toHaveCount(40);
  await expect(flatsPage.flatRow('101')).toContainText('Anita Rao');
  await expect(flatsPage.flatRow('101')).toContainText('9876543210');
  await expect(flatsPage.flatRow('101')).toContainText('History (1)');
  await expect(page.locator('#flat-rows input, #flat-rows button')).toHaveCount(0);

  await homePage.expensesLink.click();
  await expect(page.locator('#exp-total')).toHaveText('₹250');
  await expect(page.locator('#exp-form')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);

  // Even calling the save function directly stores nothing
  await page.evaluate(() => { state.fee = 5; save(); });
  await page.reload();
  expect(await page.evaluate(() => state.fee)).toBe(1000);
});

test('two more admins can be added and can change details', async ({ homePage, page }) => {
  page.on('dialog', (d) => d.accept());
  const users = new UsersPage(page);
  await users.goto();
  await users.create(['admin.two, Admin Two, , Password9', 'admin.three, Admin Three, , Password9']);
  await expect(users.createdRows).toHaveCount(2);
  for (const name of ['admin.two', 'admin.three'])
    await page.getByRole('button', { name: `Make admin: ${name}` }).click();
  await expect(users.userRows.filter({ has: page.getByRole('cell', { name: 'Admin', exact: true }) })).toHaveCount(3);

  const fee = page.getByLabel('Maintenance per flat (₹)');
  for (const [name, amount] of [['admin.two', '1200'], ['admin.three', '1300']]) {
    await signInAs(page, name);
    await fee.fill(amount);
    await fee.blur();
    await page.reload();
    await expect(fee).toHaveValue(amount);
  }

  // admin.three can't change their own role or the main admin's, but can change admin.two's
  await users.goto();
  await expect(users.userRows).toHaveCount(3);
  await expect(page.getByRole('button', { name: /^Make (admin|member): (Rajesh|admin\.three)$/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Make member: admin.two' }).click();
  await signInAs(page, 'admin.two');
  await expect(fee).toBeDisabled();
});
