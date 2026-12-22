// flats.html: the table of flats, where payments are made.
class FlatsPage {
    constructor(page) {
        this.page = page;
        this.rows = page.locator('#flat-rows tr');
        this.filter = page.getByLabel('Show');
    }

    goto() {
        return this.page.goto('/flats.html');
    }

    flatRow(flatNumber) {
        return this.rows.filter({
            has: this.page.getByRole('cell', {
                name: flatNumber,
                exact: true
            })
        });
    }

    status(flatNumber) {
        return this.flatRow(flatNumber).locator('.badge');
    }

    async pay(flatNumber, amount) {
        if (amount !== undefined) {
            await this.page.getByLabel(`Amount to pay for flat ${flatNumber}`).fill(String(amount));
        }
        await this.flatRow(flatNumber).getByRole("button", { name: "Pay", exact: true }).click();
    }
}

module.exports = { FlatsPage };
