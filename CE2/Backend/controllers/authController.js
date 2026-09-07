const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const Company = require('../models/Company');
const { sendRegistrationReceivedEmail } = require('../utils/emailService');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET || 'nexvault_fallback_secret_key_2026', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

/**
 * @route   POST /api/auth/register
 * @desc    Register a new company (creates pending account)
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { companyName, contactName, workEmail, warehouseCount, password } = req.body;

    if (!companyName || !contactName || !workEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields (company name, contact name, email, password).'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    const emailNormalized = workEmail.trim().toLowerCase();

    // Check duplicate email
    const existing = await Company.findOne({ email: emailNormalized });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A company is already registered with that email address.'
      });
    }

    const year = new Date().getFullYear();
    const random = Math.floor(1000 + Math.random() * 9000);
    const reference = `NV-${year}-${random}`;

    const company = await Company.create({
      name: companyName.trim(),
      contact: contactName.trim(),
      email: emailNormalized,
      password,
      requestedWarehouses: Number(warehouseCount) || 1,
      status: 'pending',
      reference,
      warehouses: []
    });

    // Send confirmation email via Resend / SMTP
    try {
      await sendRegistrationReceivedEmail({
        to: company.email,
        companyName: company.name,
        contactName: company.contact,
        reference
      });
    } catch (err) {
      console.warn('[Registration Email Failed]', err.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Registration received successfully. Platform admins will review your application.',
      reference,
      company: {
        id: company._id,
        name: company.name,
        email: company.email,
        contact: company.contact,
        requestedWarehouses: company.requestedWarehouses,
        status: company.status,
        reference: company.reference
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and get JWT token
 * @access  Public
 */

module.exports = { register };
