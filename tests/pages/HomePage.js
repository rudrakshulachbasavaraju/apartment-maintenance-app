class HomePage {
    constructor(page) {
        this.page = page;
        this.rows = page.locator('#flat-rows tr');
        this.collected = page.locator('#s-collected');
        this.pending = page.locator('#s-pending');
        this.filter = page.getByLabel('Show');
        this.signOutButton = page.getByRole('button', { name: 'Sign out' });
    }


    goto() {
        return this.page.goto('/home.html');
    }

    status(flatNumber) {
        return this.flatRow(flatNumber).locator('.badge ');
    }
    flatRow(flatNumber) {
        return this.rows.filter({
            has: this.page.getByRole('cell', {
                name: flatNumber,
                exact: true
            })
        });
    }

    async pay(flatNumber, amount) {

        if (amount !== undefined) {
            await this.page.getByLabel(`Amount to pay for flat ${flatNumber}`).fill(String(amount));
        }
        await this.flatRow(flatNumber).getByRole("button", { name: "Pay", exact: true }).click();

    }


}

module.exports = { HomePage };