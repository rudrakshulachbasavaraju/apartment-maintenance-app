const { test, expect } = require('../fixtures');

test('the balance carries into the next month, plus or minus', async ({ homePage, flatsPage, page }) => {
  const addExpense = async (month, amount) => {
    await page.goto('/expenses.html');
    await page.locator('#month').fill(month);
    await page.getByLabel('Amount (₹)').fill(String(amount));
    await page.getByRole('button', { name: 'Add expense' }).click();
    await expect(page.locator('#exp-total')).toHaveText(`₹${amount.toLocaleString('en-IN')}`);
  };
  const expectSummary = async (month, previous, balance) => {
    await page.locator('#month').fill(month);
    await expect(page.locator('#s-previous')).toHaveText(previous);
    await expect(page.locator('#s-balance')).toHaveText(balance);
  };

  // November: 1,000 collected, 250 spent. December: nothing collected, 1,000 spent.
  await flatsPage.goto();
  await page.locator('#month').fill('2025-11');
  await flatsPage.pay('101', '2025-11-05');
  await expect(flatsPage.status('101')).toHaveText('Paid');
  await addExpense('2025-11', 250);
  await addExpense('2025-12', 1000);

  await homePage.goto();
  await expectSummary('2025-10', '₹0', '₹0');       // later months don't count
  await expectSummary('2025-11', '₹0', '₹750');
  await expectSummary('2025-12', '₹750', '−₹250');  // plus carried in
  await expectSummary('2026-01', '−₹250', '−₹250'); // minus carried in, across the year
  await expectSummary('2026-03', '−₹250', '−₹250'); // and over months with no entries
  await expect(page.locator('#s-previous')).toHaveClass('bad');

  // The print report shows the same numbers
  await page.locator('#month').fill('2025-12');
  await page.addInitScript(() => { window.print = () => {}; });
  await page.goto('/print.html');
  await expect(page.locator('#r-previous')).toHaveText('₹750');
  await expect(page.locator('#r-balance')).toHaveText('−₹250');
});
