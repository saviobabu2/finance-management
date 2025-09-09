const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
//const isAdminAuthenticated = require('../middleware/isAdminAuthenticated');

router.get('/login', adminController.loginPage);
router.post('/login', adminController.login);
router.get('/logout', adminController.logout);



router.get('/', adminController.dashboard);
router.post('/add-department', adminController.addDepartment);


//FOR STAFF MANAGEMENT 
router.get('/staff-management', adminController.staffManager); 
router.post('/api/staff', adminController.addStaff);
router.delete('/api/staff/:staffId', adminController.deleteStaff);
router.get('/staff-hours', adminController.renderStaffHoursPage);
router.post('/api/staff/:staffId/update-hours', adminController.updateStaffDailyHours);
router.get('/staff/profile/:staffId', adminController.viewStaffProfile); 
router.post('/api/transactions/add', adminController.addTransaction);
//router.post('/api/staff/:staffId/add-additional-payment', staffAndPayrollController.addStaffAdditionalPayment);
//router.post('/api/staff/:staffId/add-other-deduction', staffAndPayrollController.addStaffOtherDeduction);
//router.post('/api/staff/:staffId/add-advance', staffAndPayrollController.addStaffAdvance);






// --- Payslip Management Routes ---
router.get('/generate-payslip', adminController.renderGeneratePayslipPage);
router.post('/api/payslips/generate', adminController.generatePayslip); // API to generate a new payslip
router.delete('/api/payslip/:payslipId', adminController.deletePayslip); // API to delete a payslip




// FOR BUSINESS MANAGEMENT PAGES 
router.get('/Business-management',adminController.businessManager);
router.post('/Business-management',adminController.addBusiness);
router.get('/business/:businessId/manage-view', adminController.loadBusinessManagementPage);
router.get('/business/:businessId/manage-departments', adminController.loadManageDepartmentsPage);
router.get('/business/:businessId/backDepartment/view',adminController.getAddDepartmentToBusinessPage);
router.post('/business/:businessId/department/add', adminController.addDepartmentsToBusiness);

// --- Existin


router.get('/accounts-management', adminController.accountsManager);
router.get('/accounts/add-debit', adminController.renderAddDebitPage); // New route
router.get('/accounts/add-credit', adminController.renderAddCreditPage); // New route
router.post('/api/transactions', adminController.addTransaction);
router.get('/api/staff/:staffId', adminController.getStaffDetailsById); // Use /api/ for clear API endpoints
router.get('/api/business/:businessId/categories', adminController.getBusinessCategories);
router.get('/locker', adminController.getLockerPage);
router.post('/locker/transaction', adminController.processLockerTransaction);



module.exports = router;
