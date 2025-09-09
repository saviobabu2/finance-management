// models/expensesModel.js
const mongoose = require('mongoose');
const { Schema } = mongoose;
// 1. Base ExpenseItem Schema (No Changes here from your last version)
const BaseExpenseItemSchema = new Schema({
    date: { type: Date, required: true },
    details: { type: String, required: true, trim: true },
    modeOfPayment: {
        type: String,
        enum: ['Cash', 'Locker', 'Bank Transfer', 'Credit Card', 'Debit Card', 'Online Transfer', 'Cheque', 'Other', 'N/A', 'GLORY'],
        default: 'N/A'
    },
    paymentStatus: {
        type: String,
        enum: ['Completed', 'Pending', 'Failed', 'Cancelled'],
        default: 'Completed'
    },
    amount: { type: Number, required: true, min: 0 }, // This is the net salary amount paid
    type: { type: String, enum: ['debit', 'credit'], required: true },
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
    category: {
        type: String,
        required: true,
        enum: [
            'Income', 'Salary', 'Rent', 'Utilities', 'Office Supplies', 'Maintenance',
            'Health Insurance', 'Retirement Contributions', 'Promotions', 'Digital Ads',
            'Marketing Materials', 'Legal Services', 'Accounting Services', 'Consulting Services',
            'Insurance Premiums', 'Loan Interest Payments', 'Bank Charges',
            'Capital Expenditures', 'Legal Settlements', 'Disaster Recovery', 'LOCKER', 'Other'
        ],
        trim: true
    }
}, {
    timestamps: true,
    discriminatorKey: 'category',
    _id: true
});

// 2. Discriminator Schemas

const IncomeSchema = new Schema({}); // For 'Income' transactions
const LockerExpenseSchema = new Schema({}); // For 'LOCKER' transactions

// PayslipSchema for 'Salary' category in Expenses.
// It just needs to link to the Staff member.
const PayslipSchema = new Schema({
    staffId: { // Link to the Staff member this salary expense is for
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Staff',
        required: true
    }
    // No other salary-specific calculation fields here, as they are in Staff.payrollHistory
});


const RentExpenseSchema = new Schema({
    propertyAddress: { type: String, trim: true },
    rentalPeriod: { type: String, trim: true },
    landlordContact: { type: String, trim: true },
    invoiceNumber: { type: String, trim: true }
});

const UtilitiesExpenseSchema = new Schema({
    utilityType: { type: String, enum: ['Electricity', 'Water', 'Internet', 'Gas', 'Other'], trim: true },
    meterReading: { type: String, trim: true },
    consumption: { type: Number, min: 0, default: 0 },
    billingPeriod: { type: String, trim: true },
    invoiceNumber: { type: String, trim: true }
});

const OfficeSuppliesExpenseSchema = new Schema({
    itemsPurchased: { type: [String], default: [] },
    supplierName: { type: String, trim: true },
    invoiceNumber: { type: String, trim: true }
});

const MaintenanceExpenseSchema = new Schema({
    serviceDescription: { type: String, trim: true },
    serviceProvider: { type: String, trim: true },
    dateOfService: { type: Date },
    invoiceNumber: { type: String, trim: true }
});

const HealthInsuranceExpenseSchema = new Schema({
    employeeName: { type: String, trim: true },
    policyNumber: { type: String, trim: true },
    premiumAmount: { type: Number, min: 0, default: 0 },
    coveragePeriod: { type: String, trim: true },
    insurerName: { type: String, trim: true }
});

const RetirementContributionsExpenseSchema = new Schema({
    employeeName: { type: String, trim: true },
    fundName: { type: String, trim: true },
    contributionPeriod: { type: String, trim: true },
    contributionAmount: { type: Number, min: 0, default: 0 }
});

const PromotionsExpenseSchema = new Schema({
    campaignName: { type: String, trim: true },
    platform: { type: String, trim: true },
    duration: { type: String, trim: true },
    targetAudience: { type: String, trim: true }
});

const DigitalAdsExpenseSchema = new Schema({
    adPlatform: { type: String, trim: true },
    campaignId: { type: String, trim: true },
    impressions: { type: Number, min: 0, default: 0 },
    clicks: { type: Number, min: 0, default: 0 }
});

const MarketingMaterialsExpenseSchema = new Schema({
    materialType: { type: String, trim: true },
    quantity: { type: Number, min: 0, default: 0 },
    supplier: { type: String, trim: true },
    invoiceNumber: { type: String, trim: true }
});

const LegalServicesExpenseSchema = new Schema({
    caseDescription: { type: String, trim: true },
    lawFirm: { type: String, trim: true },
    lawyerName: { type: String, trim: true },
    serviceDate: { type: Date }
});

const AccountingServicesExpenseSchema = new Schema({
    servicePeriod: { type: String, trim: true },
    accountantName: { type: String, trim: true },
    serviceDescription: { type: String, trim: true }
});

const ConsultingServicesExpenseSchema = new Schema({
    consultantName: { type: String, trim: true },
    projectDescription: { type: String, trim: true },
    consultingHours: { type: Number, min: 0, default: 0 }
});

const InsurancePremiumsExpenseSchema = new Schema({
    policyType: { type: String, trim: true },
    policyNumber: { type: String, trim: true },
    coveragePeriod: { type: String, trim: true },
    insurerName: { type: String, trim: true }
});

const LoanInterestPaymentsExpenseSchema = new Schema({
    loanId: { type: String, trim: true },
    lenderName: { type: String, trim: true },
    interestPeriod: { type: String, trim: true }
});

const BankChargesExpenseSchema = new Schema({
    chargeType: { type: String, trim: true },
    bankName: { type: String, trim: true },
    transactionId: { type: String, trim: true }
});

const CapitalExpendituresExpenseSchema = new Schema({
    assetName: { type: String, trim: true },
    assetType: { type: String, trim: true },
    vendor: { type: String, trim: true },
    purchaseDate: { type: Date }
});

const LegalSettlementsExpenseSchema = new Schema({
    caseReference: { type: String, trim: true },
    partyInvolved: { type: String, trim: true },
    settlementDate: { type: Date }
});

const DisasterRecoveryExpenseSchema = new Schema({
    incidentType: { type: String, trim: true },
    recoveryDate: { type: Date },
    vendorInvolved: { type: String, trim: true },
    insuranceClaimed: { type: Boolean, default: false }
});

const OtherExpenseSchema = new Schema({
    customFields: {
        type: [{
            name: { type: String, trim: true },
            value: { type: String, trim: true }
        }],
        default: []
    }
});

// 3. Main Expenses Schema
const ExpensesSchema = new Schema({
    businessId: { // Link the Expenses ledger document to a Business
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Business',
        required: true,
        unique: true // Ensure only one expenses ledger per business
    },
    expenses: { // This array holds all individual expense/income items
        type: [BaseExpenseItemSchema],
        default: []
    }
}, {
    timestamps: true
});

const Expenses = mongoose.model('Expenses', ExpensesSchema);

// 4. Define Discriminators for the 'expenses' array subdocuments
Expenses.discriminator('Income', IncomeSchema);
Expenses.discriminator('Salary', PayslipSchema); // The simplified PayslipSchema is used here
Expenses.discriminator('Rent', RentExpenseSchema);
Expenses.discriminator('Utilities', UtilitiesExpenseSchema);
Expenses.discriminator('Office Supplies', OfficeSuppliesExpenseSchema);
Expenses.discriminator('Maintenance', MaintenanceExpenseSchema);
Expenses.discriminator('Health Insurance', HealthInsuranceExpenseSchema);
Expenses.discriminator('Retirement Contributions', RetirementContributionsExpenseSchema);
Expenses.discriminator('Promotions', PromotionsExpenseSchema);
Expenses.discriminator('Digital Ads', DigitalAdsExpenseSchema);
Expenses.discriminator('Marketing Materials', MarketingMaterialsExpenseSchema);
Expenses.discriminator('Legal Services', LegalServicesExpenseSchema);
Expenses.discriminator('Accounting Services', AccountingServicesExpenseSchema);
Expenses.discriminator('Consulting Services', ConsultingServicesExpenseSchema);
Expenses.discriminator('Insurance Premiums', InsurancePremiumsExpenseSchema);
Expenses.discriminator('Loan Interest Payments', LoanInterestPaymentsExpenseSchema);
Expenses.discriminator('Bank Charges', BankChargesExpenseSchema);
Expenses.discriminator('Capital Expenditures', CapitalExpendituresExpenseSchema);
Expenses.discriminator('Legal Settlements', LegalSettlementsExpenseSchema);
Expenses.discriminator('Disaster Recovery', DisasterRecoveryExpenseSchema);
Expenses.discriminator('LOCKER', LockerExpenseSchema);
Expenses.discriminator('Other', OtherExpenseSchema);

module.exports = Expenses;