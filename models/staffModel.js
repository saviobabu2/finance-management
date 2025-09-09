// models/staffModel.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const staffSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    phone: {
        type: String,
        trim: true
    },
    position: {
        type: String,
        trim: true
    },
    dateOfJoining: {
        type: Date,
        default: Date.now
    },
    // --- Current Period Hours Tracking ---
    // These fields accumulate data for the *current* payroll period.
    // They should be reset after salary generation.
    monthlyHours: {
     
        totalHours: { // Declared or target hours for the month (e.g., 160 for full-time)
            type: Number,
            default: 0,
            min: 0
        },
        monthYear: { // Identifies the current period, e.g., "2025-08"
            type: String,
            default: () => {
                const today = new Date();
                return today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0');
            }
        },
        lastDailyUpdate: { // To track when hours were last updated
            type: Date,
            default: Date.now
        }
    },
    morningHours: { // Accumulated morning/day shift hours for the current period
        type: Number,
        default: 0,
        min: 0
    },
    nightHours: { // Accumulated night shift hours for the current period
        type: Number,
        default: 0,
        min: 0
    },

    // --- Standard Payment Rates ---
    salaryPerHour: { // Standard day hour rate
        type: Number,
        required: true,
        min: 0
    },
    salaryPerNightHour: { // Night hour rate
        type: Number,
        default: 0,
        min: 0
    },
    declaredHourSalary: { // The fixed salary for the declared hours
        type: Number,
        required: true,
        min: 0
    },
    // --- Current Period Deductions/Additions Tracking ---
    // These accumulate deductions/additions for the *current* payroll period.
    // They should be reset to 0 after salary generation.
    currentAdvance: { // Accumulative advance for the current period
        type: Number,
        default: 0,
        min: 0
    },
    currentRent: { // Accumulative rent deduction for the current period
        type: Number,
        default: 0,
        min: 0
    },
    currentOtherDeductions: [{ // Other deductions for the current period
        type: { type: String, required: true, trim: true },
        amount: { type: Number, required: true, min: 0 },
        date: { type: Date, default: Date.now } // Date when this specific deduction was incurred/recorded
    }],
    currentAdditionalPayments: [{ // Additional payments for the current period
        type: { type: String, required: true, trim: true },
        amount: { type: Number, required: true, min: 0 },
        date: { type: Date, default: Date.now } // Date when this specific addition was incurred/recorded
    }],

    // --- Payroll History (Monthly Salary Slips) ---
    // This array stores a record of each monthly salary payment (payslip).
    // It will contain the calculated values for that specific period.
    payrollHistory: [{
        paymentDate: {
            type: Date,
            required: true
        },
        payrollPeriod: { // e.g., "2025-07" for July 2025
            type: String,
            required: true,
            trim: true
        },
        grossPay: { type: Number, min: 0, default: 0 },
        totalDeductions: { type: Number, min: 0, default: 0 },
        netPay: { type: Number, min: 0, default: 0 }, // The final amount paid
        roundedFigure: { type: Number, default: 0 },
        // Details of deductions/additions for THIS specific payslip period
        advanceDeducted: { type: Number, min: 0, default: 0 },
        rentDeducted: { type: Number, min: 0, default: 0 },
        otherDeductionsDetails: [{
            type: { type: String, trim: true },
            amount: { type: Number, min: 0, default: 0 },
            date: { type: Date }
        }],
        additionalPaymentsDetails: [{
            type: { type: String, trim: true },
            amount: { type: Number, min: 0, default: 0 },
            date: { type: Date }
        }],
        transactionLedgerId: { // Link to the corresponding entry in the main Expenses ledger
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Expenses.expenses' // References a subdocument within the Expenses collection
        },
        // You could add more fields here relevant to a payslip (e.g., hours worked in period)
        hoursWorkedThisPeriod: { type: Number, default: 0 },
        morningHoursThisPeriod: { type: Number, default: 0 },
        nightHoursThisPeriod: { type: Number, default: 0 }
    }]

}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});



staffSchema.virtual('monthlyHours.HoursWorked').get(function() {
    return this.morningHours + this.nightHours;
});

// FIXED: Removed the duplicate, incorrect virtual. This is the only one now.
staffSchema.virtual('monthlyHours.extraHours').get(function() {
    if (this.monthlyHours) {
        return this.monthlyHours.HoursWorked - this.monthlyHours.totalHours;
    }
    return 0;
});

staffSchema.virtual('totalHoursPayment').get(function() {
    if (!this.monthlyHours || this.declaredHourSalary == null) return 0;
    return this.monthlyHours.totalHours * this.declaredHourSalary;
});

staffSchema.virtual('calculatedNightPayment').get(function() {
    return this.nightHours * this.salaryPerNightHour;
});


staffSchema.virtual('calculatedMorningPayment').get(function() {
    const extraHours = this.monthlyHours.HoursWorked - this.monthlyHours.totalHours;
    return Math.max(extraHours) * this.salaryPerHour;
});


// This calculates payment for extra hours worked.
staffSchema.virtual('calculatedExtraHoursPayment').get(function() {
    if (!this.monthlyHours || this.salaryPerHour == null) return 0;
    const extraHours = this.monthlyHours.extraHours;
    return Math.max(0, extraHours) * this.salaryPerHour;
});

staffSchema.virtual('grossTotalPayment').get(function() {
    const basePay = this.totalHoursPayment;
    const morningHoursPay = this.calculatedMorningPayment;
    const nightPay = this.calculatedNightPayment;
    return basePay + morningHoursPay + nightPay ;
});

staffSchema.virtual('totalCurrentDeductions').get(function() {
    const otherDeducts = this.currentOtherDeductions.reduce((sum, item) => sum + item.amount, 0);
    return this.currentAdvance + this.currentRent + otherDeducts;
});

// NEW VIRTUAL: Calculate total allowances
staffSchema.virtual('totalCurrentAdditionalPayments').get(function() {
    return this.currentAdditionalPayments.reduce((sum, item) => sum + item.amount, 0);
});

// UPDATED VIRTUAL: A more accurate 'netPay' including allowances
staffSchema.virtual('netPay').get(function() {
    return this.grossTotalPayment + this.totalCurrentAdditionalPayments - this.totalCurrentDeductions;
});



staffSchema.virtual('totalBalance').get(function() {
    return this.grossTotalPayment - this.totalCurrentDeductions;
});

staffSchema.virtual('roundedFigure').get(function() {
    return Math.round(this.totalBalance);
});

staffSchema.virtual('netPayableAmount').get(function() {
    return this.roundedFigure;
});

const Staff = mongoose.model('Staff', staffSchema);
module.exports = Staff;