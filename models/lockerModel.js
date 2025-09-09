const mongoose = require('mongoose');
const { Schema } = mongoose;

// Schema for individual transactions within the locker
const LockerTransactionSchema = new Schema({
    date: {
        type: Date,
        default: Date.now,
        required: true
    },
    type: {
        type: String,
        enum: ['credit', 'debit'],
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    // Optional: Link to a transaction in the main expenses ledger if a payment is made from the locker
    expenseLedgerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Expenses.expenses' 
    }
}, {
    timestamps: true
});

// Main schema for the locker
const LockerSchema = new Schema({
    balance: {
        type: Number,
        required: true,
        default: 0
    },
    transactions: [LockerTransactionSchema]
}, {
    timestamps: true
});

// To ensure there is only one locker document in the collection, we can use a fixed ID.
// This is a common pattern for singleton models.
LockerSchema.statics.getInstance = async function() {
    const fixedId = '60c72b9f9b1d8c001f8e4a9a'; // A constant, valid ObjectId
    let locker = await this.findById(fixedId);
    if (!locker) {
        locker = new this({ _id: fixedId, balance: 0, transactions: [] });
        await locker.save();
    }
    return locker;
};


const Locker = mongoose.model('Locker', LockerSchema);

module.exports = Locker;
