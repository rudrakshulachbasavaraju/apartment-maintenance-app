class ForgotPasswordPage {
    constructor(page) {
        this.page = page;
        this.username = page.getByLabel('Username');
        this.code = page.getByLabel('Recovery code');
        this.newPassword = page.getByLabel('New password');
        this.confirmPassword = page.getByLabel('Confirm password');
        this.resetButton = page.getByRole('button', { name: 'Reset password' });
        this.errorMessage = page.getByRole('alert');
        this.doneHeading = page.getByRole('heading', { name: 'Password changed' });
    }

    goto() {
        return this.page.goto('/forgot-password.html');
    }

    async reset(username, code, password, confirm = password) {
        await this.username.fill(username);
        await this.code.fill(code);
        await this.newPassword.fill(password);
        await this.confirmPassword.fill(confirm);
        await this.resetButton.click();
    }
}

module.exports = { ForgotPasswordPage };
