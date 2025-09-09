exports.registerPage = (req, res) => {
    res.render('user/register');
  };
  
  exports.register = (req, res) => {
    // Save user in DB
    res.redirect('/user/login');
  };
  
  exports.loginPage = (req, res) => {
    res.render('user/login');
  };
  
  exports.login = (req, res) => {
    // Authenticate user
    res.redirect('/user/dashboard');
  };
  
  exports.dashboard = (req, res) => {
    res.render('user/dashboard');
  };
  