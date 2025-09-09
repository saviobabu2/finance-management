// models/businessModel.js
const mongoose = require('mongoose');

const businessSchema = new mongoose.Schema({
  businessName: {
    type: String,
    required: true,
    trim: true,
  },
  businessType: {
    type: String,
    required: true,
    trim: true,
  },
  contactEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please use a valid email address'],
  },
  businessStatus: {
    type: String,
    enum: ['Active', 'Inactive', 'Pending'],
    default: 'Pending',
  }, 
   expensesLedger: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Expenses', 
  },
  departments: [
    {
      deptId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    }
  ]
}, {
  timestamps: true,
});

module.exports = mongoose.model('Business', businessSchema);
