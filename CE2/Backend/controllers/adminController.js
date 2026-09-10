const Company = require('../models/Company');
const Slot = require('../models/Slot');
const { sendApprovalEmail, sendRejectionEmail } = require('../utils/emailService');

/**
 * @route   GET /api/admin/companies
 * @desc    Get all company accounts (pending, approved, rejected)
 * @access  Private (Platform Admin) or Public for Admin Console sync
 */
const getAllCompanies = async (req, res, next) => {
  try {
    const companies = await Company.find()
      .select('-password')
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: companies.length,
      companies
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/admin/companies/decide
 * @route   PUT /api/admin/companies/:identifier/decide
 * @desc    Approve or reject a company registration and send SMTP notification
 * @access  Platform Admin
 */

module.exports = { getAllCompanies };
