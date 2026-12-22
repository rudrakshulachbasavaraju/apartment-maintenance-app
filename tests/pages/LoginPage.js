class LoginPage {
    constructor(page) { 
        this.page = page;
        this.heading = page.getByRole('heading', { name: 'Welcome back' });
        this.username = page.getByLabel('Username');
        this.password = page.getByLabel('Password');
        this.loginbutton = page.getByRole('button', { name: 'Sign in' });
        this.forgotpassword = page.getByRole('link', { name: 'Forgot password?' });
        this.remindMe = page.getByLabel(' Remember me');
        this.errorMessage = page.getByRole('alert');

    }

    async goTo(){  
        await this.page.goto("/login.html");
    }

    async login(username, password) {
        await this.username.fill(username);
        await this.password.fill(password);
        await this.loginbutton.click();
    }


}

module.exports = { LoginPage };