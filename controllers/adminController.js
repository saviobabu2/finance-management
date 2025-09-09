const Business = require('../models/businessModel');
const Department = require('../models/departmentModel');
const Expenses = require('../models/expensesModel');
const Staff = require('../models/staffModel.js');
const SalarySlip = require('../models/salarySlipModel');
const Locker = require('../models/lockerModel'); 



const loginPage = (req, res) => {
  res.render('admin/login');
};



const login = (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'admin123') {
    req.session.isAdmin = true;
    res.redirect('/admin/dashboard');
  } else {
    res.render('admin/login', { error: 'Invalid credentials' });
  }
};





const dashboard = (req, res) => {
  res.render('admin/dashboard', {
    layout: 'layouts/admin-layout',
    title: 'Dashboard'
  });
};




// --- Staff Management ---
// Renders the staff management page, displaying a list of all staff members
const staffManager = async (req, res) => {
  try {
      const staffList = await Staff.find({}); // Assuming Staff model is imported
      res.render('admin/staffManagement', { // Assumes staffManagement.ejs is in views/admin/
          title: 'Staff Management',
          layout: 'layouts/admin-layout', // Ensure this layout path is correct if you're using express-ejs-layouts
          staffList: staffList
      });
  } catch (e) {
      console.error("Error in staffManager:", e);
      // Ensure you have an 'error' view or handle this gracefully
      res.status(500).render('error', { message: 'Failed to load staff data.' });
  }
};






// Handles adding a new staff member via API
const addStaff = async (req, res) => {
  try {
      const {
          name,
          email,
          phone,
          position,
          dateOfJoining,
          salaryPerHour,        // Day rate
          salaryPerNightHour,   // Night rate
          monthlyHours ,
          declaredHourSalary,         // Declared hours for the current month
      } = req.body;

      // --- Basic Validation (Updated to include new required fields if applicable) ---
      // Assuming salaryPerHour is required, others can have defaults.
      if (!name || !email || !dateOfJoining || salaryPerHour == null) {
        return res.status(400).json({
            success: false,
            message: 'Missing required staff fields: Name, Email, Date of Joining, Salary Per Hour.'
        });
    }

    const parsedSalaryPerHour = parseFloat(salaryPerHour);
       

      // --- Type Conversion and Default Handling ---
      // Ensure numbers are parsed correctly
      const totalHours = (monthlyHours && monthlyHours.totalHours) ? monthlyHours.totalHours : 0;
        const parsedtotalHours = parseFloat(totalHours);
        const parsedDeclaredHourSalary = parseFloat(declaredHourSalary); // ADDED
     
      const parsedSalaryPerNightHour = (salaryPerNightHour === null || salaryPerNightHour === undefined || salaryPerNightHour === '')
      ? parsedSalaryPerHour * 1.10
      : parseFloat(salaryPerNightHour);



      // Additional validation for numeric fields
      if (isNaN(parsedSalaryPerHour) || parsedSalaryPerHour < 0) {
          return res.status(400).json({ success: false, message: 'Invalid Salary Per Hour provided.' });
      }
      if (isNaN(parsedSalaryPerNightHour) || parsedSalaryPerNightHour < 0) {
        return res.status(400).json({ success: false, message: 'Invalid Salary Per Night Hour provided.' });
    }
    if (isNaN(parsedDeclaredHourSalary) || parsedDeclaredHourSalary < 0) {
      return res.status(400).json({ success: false, message: 'Invalid Declared Hour Salary provided.' });
    }
      if (isNaN(parsedtotalHours) || parsedtotalHours < 0) {
          return res.status(400).json({ success: false, message: 'Invalid Declared Hours provided.' });
      }

      // Create new staff object
      const newStaff = new Staff({
          name,
          email,
          phone: phone || undefined, // Store as undefined if empty string
          position: position || undefined, // Store as undefined if empty string
          dateOfJoining: new Date(dateOfJoining),
          salaryPerHour: parsedSalaryPerHour,
          salaryPerNightHour: parsedSalaryPerNightHour,
          declaredHourSalary: parsedDeclaredHourSalary,
          monthlyHours: {
            totalHours: parsedtotalHours
        }
       });

      await newStaff.save();
      res.status(201).json({ success: true, message: 'Staff member added successfully!', staff: newStaff });
  } catch (error) {
      console.error('Error adding staff:', error);
      if (error.code === 11000) { // Duplicate key error (e.g., email already exists)
          return res.status(409).json({ success: false, message: 'Staff member with this email already exists.' });
      }
      // Generic server error
      res.status(500).json({ success: false, message: 'Server error while adding staff.', error: error.message });
  }
};





// Controller to delete a staff member by ID
const deleteStaff = async (req, res) => {
  try {
      const { staffId } = req.params; // Get staffId from URL parameters

      // Find the staff member by ID and delete
      const deletedStaff = await Staff.findByIdAndDelete(staffId);

      if (!deletedStaff) {
          return res.status(404).json({ success: false, message: 'Staff member not found.' });
      }

      res.status(200).json({ success: true, message: `Staff member ${deletedStaff.name} deleted successfully.` });

  } catch (error) {
      console.error('Error deleting staff member:', error);
      res.status(500).json({ success: false, message: `Server error: ${error.message}` });
  }
};







//for viewing staff profile 
const viewStaffProfile = async (req, res) => {
  try {
      const staffId = req.params.staffId;
      const staff = await Staff.findById(staffId);

      if (!staff) {
          return res.status(404).render('public/404', { title: 'Staff Not Found' }); // Or a specific staff-not-found page
      }

      res.render('admin/staffProfile', { // Create this EJS file: views/admin/staffProfile.ejs
          title: `Profile of ${staff.name}`,
          layout: 'layouts/admin-layout', // Use your admin layout
          staff: staff // Pass the found staff object to the template
      });
  } catch (error) {
      console.error('Error viewing staff profile:', error);
      res.status(500).render('error', { message: 'Failed to load staff profile.' });
  }
};






const renderStaffHoursPage = async (req, res) => {
  try {
      
      const staffList = await Staff.find({}); // Fetch all staff members from your database
      // Calculate current month and year in YYYY-MM format
      const currentDate = new Date();
      const currentMonth = String(currentDate.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
      const currentYear = currentDate.getFullYear();
      const currentMonthYear = `${currentYear}-${currentMonth}`;

      res.render('admin/staff-hours', {
          title: 'Staff Hours Management', // This title will be used in admin-layout.ejs
          layout: 'layouts/admin-layout', // Specifies the layout file to use
          staffList: staffList, // Passes the fetched staff data to the EJS view
          currentMonthYear: currentMonthYear // Passes the formatted month/year
      });
  } catch (error) {
      console.error('Error rendering staff hours page:', error);
      // Ensure 'error' view exists and is correctly configured for proper error display
      res.status(500).render('error', { message: 'Failed to load staff hours data. Please try again later.' });
  }
};




const updateStaffDailyHours = async (req, res) => {
  try {
      const { staffId } = req.params;
      const staff = await Staff.findById(staffId);

      if (!staff) {
          return res.status(404).json({ success: false, message: 'Staff member not found.' });
      }

      const dayHoursToChange = parseFloat(req.body.dayHoursToChange) || 0;
      const nightHoursToChange = parseFloat(req.body.nightHoursToChange) || 0;

      // 1. Validate to prevent total hours from going below zero
      if (staff.morningHours + dayHoursToChange < 0) {
          return res.status(400).json({ 
              success: false, 
              message: `Cannot reduce day hours by ${Math.abs(dayHoursToChange)}. Staff only has ${staff.morningHours.toFixed(2)} day hours.` 
          });
      }
      if (staff.nightHours + nightHoursToChange < 0) {
          return res.status(400).json({ 
              success: false, 
              message: `Cannot reduce night hours by ${Math.abs(nightHoursToChange)}. Staff only has ${staff.nightHours.toFixed(2)} night hours.` 
          });
      }

      const today = new Date();
      const currentMonthYear = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0');

      // 2. Handle month rollovers to reset periodic data
      if (staff.monthlyHours.monthYear !== currentMonthYear) {
          console.log(`Month rollover for ${staff.name}. Resetting monthly stats.`);
          staff.monthlyHours.monthYear = currentMonthYear;
          // Note: Since HoursWorked is now a virtual in the model, this line is not strictly needed,
          // but leaving it does no harm.
          staff.monthlyHours.HoursWorked = 0; 
          staff.morningHours = 0;
          staff.nightHours = 0;
          staff.currentAdvance = 0;
          staff.currentRent = 0;
          staff.currentOtherDeductions = [];
          staff.currentAdditionalPayments = [];
      }

      // 3. Apply the changes to the staff's hours
      staff.morningHours += dayHoursToChange;
      staff.nightHours += nightHoursToChange;

      // Set the update timestamp
      staff.monthlyHours.lastDailyUpdate = today;

      await staff.save();

      console.log(`Successfully updated hours for ${staff.name} (ID: ${staffId}).`);

      // 4. Send a successful response with the new data for the UI
      return res.status(200).json({
          success: true,
          message: `Hours updated successfully for ${staff.name}.`,
          newTotalHours: staff.monthlyHours.HoursWorked,
          newMorningHours: staff.morningHours,
          newNightHours: staff.nightHours,
          staffId: staffId
      });

  } catch (error) {
      console.error('Error updating staff daily hours:', error);
      return res.status(500).json({
          success: false,
          message: 'A server error occurred while updating hours.'
      });
  }
};




// --- Payslip Management ---
// Renders the page to generate and view payslips
const renderGeneratePayslipPage = async (req, res) => {
  try {
      // The only data needed for the new editable view is the full list of staff.
      // The virtuals in your model will be calculated automatically.
      const staffList = await Staff.find({}).sort({ name: 1 });

      res.render('admin/generate-payslip', {
          title: 'Generate Payroll',
          layout: 'layouts/admin-layout',
          staffList: staffList // Pass the full staff list to the EJS template
      });
  } catch (error) {
      console.error('Error rendering generate payslip page:', error);
      res.status(500).render('error', { message: 'Failed to load payslip generation page.' });
  }
};



// Handles the generation and saving of a new payslip via API
const generatePayslip = async (req, res) => {
  try {
      const { staffId, staffName, monthYear } = req.body;

      if (!staffId || !staffName || !monthYear) {
          return res.status(400).json({ success: false, message: 'Missing staff ID, name, or month/year.' });
      }

      const staff = await Staff.findById(staffId);
      if (!staff) {
          return res.status(404).json({ success: false, message: 'Staff member not found.' });
      }

      // Check if a payslip for this staff and month/year already exists to prevent duplicates
      const existingPayslip = await SalarySlip.findOne({ staffId: staffId, monthYear: monthYear });
      if (existingPayslip) {
          return res.status(409).json({ success: false, message: 'Payslip for this staff and month already exists. Please delete the existing one if you need to regenerate.' });
      }

      // --- Payslip Calculation Logic ---
      let totalHoursForPayslip = 0;
      if (staff.monthlyHours.monthYear === monthYear) {
          totalHoursForPayslip = staff.monthlyHours.totalHoursWorked;
      } else {
          console.warn(`Generating payslip for a past month (${monthYear}) for ${staff.name}. Monthly hours might not be accurate as only current month's hours are stored.`);
      }

      const salaryPerHour = staff.baseSalary / 160; // Example: assuming 160 standard hours in a month for base salary calculation
      const totalPayment = totalHoursForPayslip * salaryPerHour;

      // --- Placeholder for other complex calculations/data fetching ---
      const declaredHours = totalHoursForPayslip;
      const balanceHours = 0;
      const nightHours = 0;
      const nightTotalPayment = 0;
      const morningHours = 0;
      const morningTotalPayment = 0;
      const advance = 0;
      const rentDeduction = 0;
      const otherDeductions = [];
      const additionalPayments = [];

      let totalBalance = totalPayment - advance - rentDeduction;
      otherDeductions.forEach(d => totalBalance -= d.amount);

      const roundedFigure = Math.round(totalBalance);
      let totalGiven = roundedFigure;
      additionalPayments.forEach(p => totalGiven += p.amount);

      const newPayslip = new SalarySlip({
          staffId: staff._id,
          staffName: staff.name,
          monthYear: monthYear,
          totalHours: totalHoursForPayslip,
          declaredHours: declaredHours,
          balanceHours: balanceHours,
          salaryPerHour: salaryPerHour,
          nightHours: nightHours,
          nightTotalPayment: nightTotalPayment,
          morningHours: morningHours,
          morningTotalPayment: morningTotalPayment,
          totalPayment: totalPayment,
          advance: advance,
          rentDeduction: rentDeduction,
          otherDeductions: otherDeductions,
          totalBalance: totalBalance,
          roundedFigure: roundedFigure,
          additionalPayments: additionalPayments,
          totalGiven: totalGiven,
      });

      await newPayslip.save();

      res.status(201).json({ success: true, message: `Payslip generated successfully for ${staff.name} for ${monthYear}!`, payslip: newPayslip });

  } catch (error) {
      console.error('Error generating payslip:', error);
      if (error.code === 11000) {
          return res.status(409).json({ success: false, message: 'A payslip for this staff member and month already exists.' });
      }
      res.status(500).json({ success: false, message: 'Server error while generating payslip.', error: error.message });
  }
};

// Handles deleting a payslip via API
const deletePayslip = async (req, res) => {
  try {
      const { payslipId } = req.params;
      const result = await SalarySlip.findByIdAndDelete(payslipId);

      if (!result) {
          return res.status(404).json({ success: false, message: 'Payslip not found.' });
      }
      res.status(200).json({ success: true, message: 'Payslip deleted successfully!' });
  } catch (error) {
      console.error('Error deleting payslip:', error);
      res.status(500).json({ success: false, message: 'Server error while deleting payslip.', error: error.message });
  }
};







//DEPARTMENT & BUSINESS  RELATED THINGS 
const addDepartment = async (req, res) => {
  const { name, head } = req.body;
  try {
    const newDept = new Department({ name, head, staffCount: 0 });
    await newDept.save();
  } catch (e) {
    console.error('Error creating department:', e);
  }
  res.redirect('/admin/dp-staff');
};



const businessManager = async (req, res) => {
  try {
    const businessList = await Business.find({});
    res.render('admin/business-management', {
      businessList,
      layout: 'layouts/admin-layout',
      title: 'Business Management'
    });
  } catch (e) {
    console.error(e);
    res.render('admin/business-management', {
      businessList: [],
      layout: 'layouts/admin-layout',
      title: 'Business Management'
    });
  }
};

const addBusiness = async (req, res) => {
  const { businessName, businessType, contactEmail, businessStatus } = req.body;
  try {
    await new Business({ businessName, businessType, contactEmail, businessStatus }).save();
  } catch (e) {
    console.error('Error adding business:', e);
  }
  res.redirect('/admin/business-management');
};

const loadBusinessManagementPage = async (req, res) => {
  const { businessId } = req.params;
  try {
    const business = await Business.findById(businessId).populate('departments.deptId');
    if (!business) {
      return res.status(404).render('admin/business-not-found', {
        title: 'Business Not Found',
        layout: 'layouts/admin-layout'
      });
    }
    const departmentList = business.departments.map(d => d.deptId);
    res.render('admin/bus-man-view', {
      title: 'Business Management',
      layout: 'layouts/admin-layout',
      business,
      departmentList
    });
  } catch (e) {
    console.error(e);
    res.status(500).render('admin/bus-man-view', {
      title: 'Business Management',
      layout: 'layouts/admin-layout',
      business: null,
      departmentList: []
    });
  }
};

const loadManageDepartmentsPage = async (req, res) => {
  const { businessId } = req.params;
  try {
    const business = await Business.findById(businessId).populate('departments.deptId');
    if (!business) {
      return res.status(404).render('admin/business-not-found', {
        title: 'Business Not Found',
        layout: 'layouts/admin-layout'
      });
    }
    const departmentList = business.departments.map(dep => dep.deptId).filter(Boolean);
    res.render('admin/bus-man-dept', {
      title: 'Manage Departments',
      layout: 'layouts/admin-layout',
      business,
      departmentList
    });
  } catch (e) {
    console.error(e);
    res.status(500).render('admin/bus-man-dept', {
      title: 'Manage Departments',
      layout: 'layouts/admin-layout',
      business: null,
      departmentList: []
    });
  }
};

const getAddDepartmentToBusinessPage = async (req, res) => {
  const { businessId } = req.params;
  try {
    const business = await Business.findById(businessId);
    const departments = await Department.find({});
    if (!business) return res.status(404).send('Business not found.');
    res.render('admin/bus-man-addDept', { business, departments });
  } catch (e) {
    console.error(e);
    res.status(500).send('Server Error');
  }
};

const addDepartmentsToBusiness = async (req, res) => {
  const { businessId } = req.params;
  let { departmentIds } = req.body;
  if (!Array.isArray(departmentIds)) departmentIds = departmentIds ? [departmentIds] : [];
  try {
    const business = await Business.findById(businessId);
    if (!business) return res.status(404).send('Business not found.');
    departmentIds.forEach(deptId => {
      if (!business.departments.some(bd => bd.deptId.toString() === deptId)) {
        business.departments.push({ deptId });
      }
    });
    await business.save();
    res.redirect(`/business-details?id=${businessId}`);
  } catch (e) {
    console.error(e);
    res.status(500).send('Server Error');
  }
};




// NEW: Controller to fetch a single staff member's details by ID
const getStaffDetailsById = async (req, res) => {
  try {
      const { staffId } = req.params; // Get staffId from URL parameters

      if (!staffId) {
          return res.status(400).json({ success: false, message: 'Staff ID is required.' });
      }

      // Use populate if staff has refs that need to be included
      // .lean() makes the result a plain JavaScript object, faster for read-only ops
      const staff = await Staff.findById(staffId).select('-password').lean();
      // The .select('-password') is good practice if your Staff model includes a password.

      if (!staff) {
          return res.status(404).json({ success: false, message: 'Staff member not found.' });
      }

      // Send back only the necessary staff data including virtuals
      // Mongoose virtuals are automatically included if toJSON: { virtuals: true } is set in schema
      res.status(200).json({ success: true, staff });

  } catch (error) {
      console.error('Error fetching staff details by ID:', error);
      // IMPORTANT: Send a JSON error response for API calls, not render a view
      res.status(500).json({ success: false, message: 'Server error fetching staff details.', error: error.message });
  }
};






const accountsManager = async (req, res) => {
  console.log("ithin akath unde");
  
  const today = new Date();
  const currentMonth = today.toLocaleString('default', { month: 'long', year: 'numeric' });

  try {
    // Fetch all businesses (for the "Manage Business Expenses" section)
    const businessList = await Business.find({});

    // --- Logic to fetch and filter transactions for the main ledger ---
    const monthIndex = today.getMonth(); 
    const currentYear = today.getFullYear();

    // Fetch all Expenses documents
    const allExpensesDocuments = await Expenses.find({});
  
    let allTransactions = [];



    allExpensesDocuments.forEach(expensesDoc => {
      expensesDoc.expenses.forEach(expenseItem => {
        allTransactions.push({
          ...expenseItem.toObject(), 
          _id: expenseItem._id,
          businessId: expenseItem.businessId 
        });
      });
    });
    

    // Filter transactions for the current month and year
    const currentMonthTransactions = allTransactions.filter(transaction => {
      const transactionDate = new Date(transaction.date);
      return transactionDate.getMonth() === monthIndex && transactionDate.getFullYear() === currentYear;
    });

    // To calculate a proper running balance, we need transactions in chronological order.
    // Then, we'll reverse them for display (latest on top).
    const transactionsForBalanceCalc = [...currentMonthTransactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let balance = 0; // This would ideally be the closing balance of the previous month.
                     // For this example, we start at 0 for the month's transactions.

    const transactionsWithBalance = transactionsForBalanceCalc.map(transaction => {
        if (transaction.type === 'debit') {
            balance -= transaction.amount;
        } else if (transaction.type === 'credit') {
            balance += transaction.amount;
        }
        return { ...transaction, currentBalance: balance };
    });

    // Reverse back to latest on top for display
    transactionsWithBalance.reverse();
    
    res.render('admin/accountsManagement', { // <--- Changed from 'expensesManagement' to 'accountsManagement'
      title: 'Accounts Management',
      layout: 'layouts/admin-layout',
      businessList: businessList,
      transactions: transactionsWithBalance,
      currentMonth: currentMonth
    });

  } catch (error) {
    console.error("Error in accountsManager:", error);
    // AND CHANGE THIS LINE IN THE ERROR BLOCK:
    res.status(500).render('admin/accountsManagement', { // <--- Changed from 'expensesManagement' to 'accountsManagement'
        layout: 'layouts/admin-layout',
        title: 'Accounts Management',
        businessList: [],
        transactions: [],
        currentMonth: currentMonth
    });
  }
};



const renderTransactionForm = async (res, title, transactionType) => {
  try {
    const businessList = await Business.find({}, 'businessName _id');
    const staffList = await Staff.find({}, 'name _id').sort({ name: 1 });

    // 2. Get all possible categories from the model's schema
    const allCategories = Expenses.schema.path('expenses.0.category').enumValues;

    // 3. Filter out categories that are not for expenses (like 'Income')
    const expenseCategories = allCategories.filter(cat => cat !== 'Income');

    // 2. Render the single, dynamic EJS template with the correct data
    res.render('admin/addExpense', {
      title,
      layout: 'layouts/admin-layout',
      businessList,
      staffList,
      transactionType,
      expenseCategories
    });
  } catch (error) {
    console.error(`Error rendering ${transactionType} page:`, error);
    res.status(500).send('Failed to load the form.');
  }
};



// Controller for rendering the DEBIT form page
const renderAddDebitPage = async (req, res) => {
  renderTransactionForm(res, 'Add Debit / Expense', 'debit');
};



// FOR CATEGROY FIELDS WHILE ADDING DEBIT TRANSACTION
const extractCategorySpecificFields = (category, body) => {
  const specificFields = {};

  switch (category) {
      case 'Salary':
          // The 'Salary' discriminator in Expenses model only needs staffId.
          // Other details like totalPayment, advance, etc., are now managed in Staff.payrollHistory.
          if (body.staffId) {
            specificFields.staffId = body.staffId;
        }
          break;
          case 'Rent':
            specificFields.propertyAddress = body.propertyAddress;
            specificFields.rentalPeriod = body.rentalPeriod;
            specificFields.landlordContact = body.landlordContact;
            specificFields.invoiceNumber = body.rentInvoiceNumber;
            break;
      case 'Utilities':
          specificFields.utilityType = body.utilityType;
          specificFields.meterReading = body.meterReading;
          specificFields.consumption = parseFloat(body.consumption) || 0;
          specificFields.billingPeriod = body.billingPeriod;
          specificFields.invoiceNumber = body.utilityInvoiceNumber;
          break;
      case 'Office Supplies':
          specificFields.itemsPurchased = Array.isArray(body.itemsPurchased) ? body.itemsPurchased : (body.itemsPurchased ? body.itemsPurchased.split(',').map(s => s.trim()) : []);
          specificFields.supplierName = body.supplierName;
          specificFields.invoiceNumber = body.officeSuppliesInvoiceNumber;
          break;
      case 'Maintenance':
          specificFields.serviceDescription = body.serviceDescription;
          specificFields.serviceProvider = body.serviceProvider;
          specificFields.dateOfService = body.dateOfService ? new Date(body.dateOfService) : undefined;
          specificFields.invoiceNumber = body.maintenanceInvoiceNumber;
          break;
      case 'Health Insurance':
          specificFields.employeeName = body.hiEmployeeName;
          specificFields.policyNumber = body.policyNumber;
          specificFields.premiumAmount = parseFloat(body.premiumAmount) || 0;
          specificFields.coveragePeriod = body.coveragePeriod;
          specificFields.insurerName = body.insurerName;
          break;
      case 'Retirement Contributions':
          specificFields.employeeName = body.rcEmployeeName;
          specificFields.fundName = body.fundName;
          specificFields.contributionPeriod = body.contributionPeriod;
          specificFields.contributionAmount = parseFloat(body.contributionAmount) || 0;
          break;
      case 'Promotions':
          specificFields.campaignName = body.campaignName;
          specificFields.platform = body.platform;
          specificFields.duration = body.duration;
          specificFields.targetAudience = body.targetAudience;
          break;
      case 'Digital Ads':
          specificFields.adPlatform = body.adPlatform;
          specificFields.campaignId = body.campaignId;
          specificFields.impressions = parseInt(body.impressions) || 0;
          specificFields.clicks = parseInt(body.clicks) || 0;
          break;
      case 'Marketing Materials':
          specificFields.materialType = body.materialType;
          specificFields.quantity = parseInt(body.quantity) || 0;
          specificFields.supplier = body.supplier;
          specificFields.invoiceNumber = body.mmInvoiceNumber;
          break;
      case 'Legal Services':
          specificFields.caseDescription = body.caseDescription;
          specificFields.lawFirm = body.lawFirm;
          specificFields.lawyerName = body.lawyerName;
          specificFields.serviceDate = body.serviceDate ? new Date(body.serviceDate) : undefined;
          break;
      case 'Accounting Services':
          specificFields.servicePeriod = body.servicePeriod;
          specificFields.accountantName = body.accountantName;
          specificFields.serviceDescription = body.accountingServiceDescription;
          break;
      case 'Consulting Services':
          specificFields.consultantName = body.consultantName;
          specificFields.projectDescription = body.projectDescription;
          specificFields.consultingHours = parseFloat(body.consultingHours) || 0;
          break;
      case 'Insurance Premiums':
          specificFields.policyType = body.policyType;
          specificFields.policyNumber = body.ipPolicyNumber;
          specificFields.coveragePeriod = body.ipCoveragePeriod;
          specificFields.insurerName = body.ipInsurerName;
          break;
      case 'Loan Interest Payments':
          specificFields.loanId = body.loanId;
          specificFields.lenderName = body.lenderName;
          specificFields.interestPeriod = body.interestPeriod;
          break;
      case 'Bank Charges':
          specificFields.chargeType = body.chargeType;
          specificFields.bankName = body.bankName;
          specificFields.transactionId = body.transactionId;
          break;
      case 'Capital Expenditures':
          specificFields.assetName = body.assetName;
          specificFields.assetType = body.assetType;
          specificFields.vendor = body.vendor;
          specificFields.purchaseDate = body.purchaseDate ? new Date(body.purchaseDate) : undefined;
          break;
      case 'Legal Settlements':
          specificFields.caseReference = body.caseReference;
          specificFields.partyInvolved = body.partyInvolved;
          specificFields.settlementDate = body.settlementDate ? new Date(body.settlementDate) : undefined;
          break;
      case 'Disaster Recovery':
          specificFields.incidentType = body.incidentType;
          specificFields.recoveryDate = body.recoveryDate ? new Date(body.recoveryDate) : undefined;
          specificFields.vendorInvolved = body.vendorInvolved;
          specificFields.insuranceClaimed = body.insuranceClaimed === 'true';
          break;
      case 'Other':
          if (body.otherDetailsDescription) {
              specificFields.customFields = [{ name: 'Details', value: body.otherDetailsDescription.trim() }];
          } else {
              specificFields.customFields = [];
          }
          break;
  }
  return specificFields;
};






const renderAddCreditPage = async (req, res) => {
  renderTransactionForm(res, 'Add Credit / Income', 'credit');
};






const getStaffDetailsForPayslip = async (req, res) => {
  try {
      const staff = await Staff.findById(req.params.id);
      if (!staff) {
          return res.status(404).json({ success: false, message: 'Staff not found' });
      }
      // Mongoose automatically calculates virtuals, so they will be included in the response
      res.json({ success: true, staff });
  } catch (error) {
      console.error('Error fetching staff details:', error);
      res.status(500).json({ success: false, message: 'Server error fetching staff data.' });
  }
};



const addStaffAdvance = async (req, res) => {
  try {
      const { staffId, amount, date, description } = req.body; // Description optional

      const staff = await Staff.findById(staffId);
      if (!staff) {
          return res.status(404).json({ success: false, message: 'Staff member not found.' });
      }

      const advanceAmount = parseFloat(amount);
      if (isNaN(advanceAmount) || advanceAmount < 0) {
          return res.status(400).json({ success: false, message: 'Invalid advance amount provided.' });
      }

      staff.currentAdvance += advanceAmount; // Accumulate advance for current period

      await staff.save();
      res.status(200).json({ success: true, message: 'Advance added successfully.', currentAdvance: staff.currentAdvance });

  } catch (error) {
      console.error('Error adding staff advance:', error);
      res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// Function to add other deductions to a staff member's current period
const addStaffOtherDeduction = async (req, res) => {
  try {
      const { staffId, type, amount, date, description } = req.body;

      const staff = await Staff.findById(staffId);
      if (!staff) {
          return res.status(404).json({ success: false, message: 'Staff member not found.' });
      }

      const deductionAmount = parseFloat(amount);
      if (isNaN(deductionAmount) || deductionAmount < 0) {
          return res.status(400).json({ success: false, message: 'Invalid deduction amount provided.' });
      }

      staff.currentOtherDeductions.push({
          type: type || 'Other',
          amount: deductionAmount,
          date: date ? new Date(date) : new Date(),
          description: description || ''
      });

      await staff.save();
      res.status(200).json({ success: true, message: 'Other deduction added successfully.', otherDeductions: staff.currentOtherDeductions });

  } catch (error) {
      console.error('Error adding staff other deduction:', error);
      res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};

// Function to add additional payments to a staff member's current period
const addStaffAdditionalPayment = async (req, res) => {
  try {
      const { staffId, type, amount, date, description } = req.body;

      const staff = await Staff.findById(staffId);
      if (!staff) {
          return res.status(404).json({ success: false, message: 'Staff member not found.' });
      }

      const paymentAmount = parseFloat(amount);
      if (isNaN(paymentAmount) || paymentAmount < 0) {
          return res.status(400).json({ success: false, message: 'Invalid additional payment amount provided.' });
      }

      staff.currentAdditionalPayments.push({
          type: type || 'Bonus',
          amount: paymentAmount,
          date: date ? new Date(date) : new Date(),
          description: description || ''
      });

      await staff.save();
      res.status(200).json({ success: true, message: 'Additional payment added successfully.', additionalPayments: staff.currentAdditionalPayments });

  } catch (error) {
      console.error('Error adding staff additional payment:', error);
      res.status(500).json({ success: false, message: 'Server error.', error: error.message });
  }
};







const addTransaction = async (req, res) => {
  try {
      const {
          businessId,
          transactionDate,
          transactionDetails,
          transactionAmount,
          transactionType, // 'debit' or 'credit'
          modeOfPayment,
          transactionCategory, // Required for 'debit' type
          paymentStatus, // Required for 'debit' type
          // Staff ID is specifically handled inside 'Salary' category logic
          staffId // Pass staffId here if it's a salary transaction
      } = req.body;

      // Basic validation
      if (!businessId || !transactionDate || !transactionDetails || !transactionAmount || !transactionType || !modeOfPayment) {
          return res.status(400).json({ success: false, message: 'Missing common required transaction fields.' });
      }

      const amount = parseFloat(transactionAmount);
      if (isNaN(amount) || amount < 0) {
          return res.status(400).json({ success: false, message: 'Invalid transaction amount. Must be a non-negative number.' });
      }

      const business = await Business.findById(businessId);
      if (!business) {
          return res.status(404).json({ success: false, message: 'Business not found.' });
      }

      let expensesLedger = await Expenses.findOne({ businessId: business._id });
      if (!expensesLedger) {
          expensesLedger = new Expenses({ businessId: business._id, expenses: [] });
          // Link this ledger to the business if your Business model has a ref
          business.expensesLedger = expensesLedger._id;
          await business.save();
      }

      let newTransactionData = {
          date: new Date(transactionDate),
          details: transactionDetails,
          amount,
          type: transactionType,
          businessId,
          modeOfPayment
      };

      if (transactionType === 'debit') {
          if (!transactionCategory) {
              return res.status(400).json({ success: false, message: 'Expense Category is required for debit transactions.' });
          }
          newTransactionData.paymentStatus = paymentStatus || 'Completed'; // Default to Completed if not provided
          newTransactionData.category = transactionCategory;

          // Extract and merge category-specific fields (excluding detailed salary calcs)
          const specificFields = extractCategorySpecificFields(transactionCategory, req.body);
          Object.assign(newTransactionData, specificFields);

          // Special handling for Salary: just link to staff, no more internal calculations here.
          if (transactionCategory === 'Salary') {
              if (!staffId) {
                  return res.status(400).json({ success: false, message: 'Staff member ID is required for a salary transaction.' });
              }
              newTransactionData.staffId = staffId; // This links the expense to the staff
          }

      } else if (transactionType === 'credit') {
          newTransactionData.category = 'Income'; // Default for credits
          newTransactionData.paymentStatus = 'Completed'; // Assuming income is completed upon receipt
      } else {
          return res.status(400).json({ success: false, message: 'Invalid transaction type. Must be "debit" or "credit".' });
      }

      // Push to Ledger
      expensesLedger.expenses.push(newTransactionData);
      await expensesLedger.save(); // Save ledger to get the _id of the new subdocument

      // Get the _id of the newly added expense subdocument.
      const newExpenseId = expensesLedger.expenses[expensesLedger.expenses.length - 1]._id;

      // --- Post-save logic (e.g., Locker updates, linking to payrollHistory) ---
      if (newTransactionData.category === 'LOCKER' && transactionType === 'debit') {
          const Locker = require('../models/lockerModel'); // Assuming your Locker model
          const locker = await Locker.getInstance();
          if (locker) {
              locker.balance -= newTransactionData.amount;
              locker.transactions.push({
                  type: 'debit',
                  amount: newTransactionData.amount,
                  description: newTransactionData.details,
                  expenseLedgerId: newExpenseId
              });
              await locker.save();
          } else {
              console.warn('Locker instance not found for LOCKER transaction.');
          }
      }
      // IMPORTANT: The `Salary` specific post-save logic (linking `transactionLedgerId`
      // to `staff.payrollHistory`) will be handled by the `generatePayslip` function,
      // as that's where the payroll history is created. This `addTransaction`
      // merely logs the net salary *expense* in the main ledger.

      res.status(201).json({ success: true, message: 'Transaction recorded successfully!', transaction: newTransactionData });

  } catch (error) {
      console.error('Error adding transaction:', error);
      res.status(500).json({ success: false, message: 'Server error while recording transaction.', error: error.message });
  }
};




const getBusinessCategories = async (req, res) => {
  try {
      const { businessId } = req.params;

      const business = await Business.findById(businessId).populate('expensesLedger');
      if (!business) {
          return res.status(404).json({ success: false, message: 'Business not found.' });
      }

      if (!business.expensesLedger || business.expensesLedger.expenses.length === 0) {
          return res.status(200).json({ success: true, categories: [] });
      }

      // Get a unique set of category names from the expenses array
      const uniqueCategories = [...new Set(business.expensesLedger.expenses.map(exp => exp.category))];

      // Map the unique names to the desired object structure for the response
      const categoriesWithDescription = uniqueCategories.map(cat => ({
          name: cat,
          description: `Transactions related to ${cat}`
      }));

      res.status(200).json({ success: true, categories: categoriesWithDescription });

  } catch (error) {
      console.error('Error fetching business categories:', error);
      res.status(500).json({ success: false, message: 'Server error while fetching categories.', error: error.message });
  }
};



const getLockerPage = async (req, res) => {
  try {
      // Use the static method to get the single locker instance
      const locker = await Locker.getInstance();
      
      res.render('admin/locker', { // Renders the 'locker.ejs' file
          title: 'Locker Management',
          layout: 'layouts/admin-layout', // Assuming you use express-ejs-layouts
          locker: locker
      });
  } catch (error) {
      console.error('Error fetching locker data:', error);
      // It's good practice to have an error page
      res.status(500).send('Server Error: Could not retrieve locker data.');
  }
};



const processLockerTransaction = async (req, res) => {
  const { type, amount, description } = req.body;
  const numericAmount = parseFloat(amount);

  // Basic validation
  if (!type || !numericAmount || numericAmount <= 0 || !description) {
      // Optionally, use connect-flash to send an error message back to the user
      console.log("Validation failed: Missing required fields.");
      return res.redirect('/admin/accounts/locker');
  }

  try {
      const locker = await Locker.getInstance();

      // Check for sufficient funds on debit
      if (type === 'debit' && numericAmount > locker.balance) {
          console.log("Transaction failed: Insufficient funds in locker.");
          // Optionally, use connect-flash to send an error message
          return res.redirect('/admin/accounts/locker');
      }

      // Update locker balance based on transaction type
      locker.balance += (type === 'credit' ? numericAmount : -numericAmount);

      // Create the new transaction record for the locker's history
      const newLockerTransaction = { type, amount: numericAmount, description };

      // If it's a debit (a payment), also create a corresponding transaction in the main expenses ledger
      if (type === 'debit') {
          // We need a business to associate this expense with. Find the first one as a default.
          const defaultBusiness = await Business.findOne();
          if (defaultBusiness) {
              let expensesLedger = await Expenses.findById(defaultBusiness.expensesLedger);
              if (!expensesLedger) {
                  expensesLedger = new Expenses({ expenses: [] });
                  defaultBusiness.expensesLedger = expensesLedger._id;
                  await defaultBusiness.save();
              }

              const expenseItem = {
                  date: new Date(),
                  details: `Payment from Locker: ${description}`,
                  modeOfPayment: 'Locker', // Custom mode of payment
                  paymentStatus: 'Completed',
                  amount: numericAmount,
                  type: 'debit',
                  businessId: defaultBusiness._id,
                  category: 'Other', // Default category for locker payments
                  customFields: [{ name: 'Details', value: `Paid from locker for: ${description}` }]
              };
              
              expensesLedger.expenses.push(expenseItem);
              await expensesLedger.save();

              // Link the locker transaction to the main ledger transaction for reference
              newLockerTransaction.expenseLedgerId = expensesLedger.expenses[expensesLedger.expenses.length - 1]._id;
          }
      }
      
      // Add the new transaction to the locker's history and save the locker document
      locker.transactions.push(newLockerTransaction);
      await locker.save();

      console.log(`Locker transaction successful. New balance: ${locker.balance}`);
      res.redirect('/admin/accounts/locker');

  } catch (error) {
      console.error('Error processing locker transaction:', error);
      res.status(500).send('Server Error: Could not process transaction.');
  }
};




const logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/admin/login');
  });
};




module.exports = {
  loginPage,
  login,
  dashboard,
  staffManager,
  addStaff,
 deleteStaff,
 viewStaffProfile,
 renderStaffHoursPage,
 updateStaffDailyHours,
 renderGeneratePayslipPage,
 getStaffDetailsForPayslip,
 generatePayslip,
 deletePayslip,
  addDepartment,
  businessManager,
  addBusiness,
  loadBusinessManagementPage,
  loadManageDepartmentsPage,
  getAddDepartmentToBusinessPage,
  addDepartmentsToBusiness,
  accountsManager,
  renderTransactionForm,
  renderAddDebitPage,
  renderAddCreditPage,
  addStaffAdvance, 
  addStaffOtherDeduction,
  addStaffAdditionalPayment,
  getStaffDetailsById,
  addTransaction,
  getLockerPage,
  processLockerTransaction,
  getBusinessCategories,
  logout
};
