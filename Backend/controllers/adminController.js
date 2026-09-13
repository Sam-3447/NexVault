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
const decideCompany = async (req, res, next) => {
  try {
    const identifier = req.params.identifier || req.body.email || req.body.id;
    const { decision, reason } = req.body;

    if (!identifier) {
      return res.status(400).json({
        success: false,
        message: 'Company identifier (id or email) is required.'
      });
    }

    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "Decision must be either 'approved' or 'rejected'."
      });
    }

    // Find by either MongoDB _id or by email
    const query = identifier.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: identifier }
      : { email: identifier.trim().toLowerCase() };

    const company = await Company.findOne(query);

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found.'
      });
    }

    company.status = decision;
    company.decidedAt = new Date();
    if (reason) company.decisionNote = reason;

