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

    // Pays the full amount due. date is optional ('YYYY-MM-DD', e.g. '2026-12-05'): leave it out to pay today.
    async pay(flatNumber, date) {
        if (date !== undefined) {
            await this.page.getByLabel(`Payment date for flat ${flatNumber}`).fill(date);
        }
        await this.flatRow(flatNumber).getByRole("button", { name: "Pay", exact: true }).click();
    }
}

module.exports = { FlatsPage };
