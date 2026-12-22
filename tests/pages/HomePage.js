// home.html is now the "Monthly summary" page: the totals cards and the menu.
class HomePage {
    constructor(page) {
        this.page = page;
        this.collected = page.locator('#s-collected');
        this.pending = page.locator('#s-pending');
        this.spent = page.locator('#s-spent');
        this.signOutButton = page.getByRole('button', { name: 'Sign out' });
        // Menu links to the other pages
        this.summaryLink = page.getByRole('link', { name: 'Monthly summary' });
        this.flatsLink = page.getByRole('link', { name: 'Flats' });
        this.expensesLink = page.getByRole('link', { name: 'Expenditure' });
    }

    goto() {
        return this.page.goto('/home.html');
    }
}

module.exports = { HomePage };
