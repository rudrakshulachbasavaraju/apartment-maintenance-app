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

    // The "Paid on" cell: date of the latest payment
    paidOn(flatNumber) {
        return this.flatRow(flatNumber).locator('.paid-on');
    }

    // amount and date are optional: leave them out to pay the full amount today.
    // date is 'YYYY-MM-DD', e.g. '2026-12-05'
    async pay(flatNumber, amount, date) {
        if (amount !== undefined) {
            await this.page.getByLabel(`Amount to pay for flat ${flatNumber}`).fill(String(amount));
        }
        if (date !== undefined) {
            await this.page.getByLabel(`Payment date for flat ${flatNumber}`).fill(date);
        }
        await this.flatRow(flatNumber).getByRole("button", { name: "Pay", exact: true }).click();
    }
}

module.exports = { FlatsPage };
