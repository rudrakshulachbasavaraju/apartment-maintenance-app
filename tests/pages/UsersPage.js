// users.html: the admin creates logins here, many at a time.
class UsersPage {
    constructor(page) {
        this.page = page;
        this.list = page.getByLabel('User list');
        this.file = page.getByLabel('Or choose a CSV file');
        this.createButton = page.getByRole('button', { name: 'Create users' });
        this.createdHeading = page.locator('#created-h');
        this.createdRows = page.locator('#created-rows tr');
        this.userRows = page.locator('#user-rows tr');
        this.errors = page.getByRole('alert');
        this.downloadButton = page.getByRole('button', { name: /Download login details/ });
    }

    goto() {
        return this.page.goto('/users.html');
    }

    async create(lines) {
        await this.list.fill(lines.join('\n'));
        await this.createButton.click();
    }

    // Reads one row of the "created" table: the only place passwords are shown
    async details(index) {
        const [username, name, flat, password, code] =
            await this.createdRows.nth(index).getByRole('cell').allTextContents();
        return { username, name, flat, password, code };
    }
}

module.exports = { UsersPage };
