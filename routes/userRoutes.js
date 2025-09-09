const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

router.get('/register', userController.registerPage);
router.post('/register', userController.register);

router.get('/login', userController.loginPage);
router.post('/login', userController.login);

router.get('/dashboard', userController.dashboard); 



module.exports = router;
