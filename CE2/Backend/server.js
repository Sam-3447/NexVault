require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { initTransporter } = require('./config/nodemailer');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const warehouseRoutes = require('./routes/warehouseRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Trust proxy for Render / Vercel cloud deployment load balancers
app.set('trust proxy', 1);

// Connect to MongoDB
connectDB();

// Initialize SMTP Mailer in background
initTransporter().catch(err => {
  console.warn('[SMTP Init Warning]', err.message);
});

// Configure CORS for Vercel Frontend and Local Development
const allowedOrigins = [
  'http://localhost:5001',
  'http://localhost:3000',
  'http://127.0.0.1:5001',
  'http://127.0.0.1:3000',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    // Allow any Vercel domain (*.vercel.app) or explicitly listed origins
    if (origin.endsWith('.vercel.app') || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Allow fallback for other origins
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files seamlessly if running monolithic or local
app.use(express.static(path.join(__dirname, '../Frontend')));
app.use(express.static(path.join(__dirname)));

module.exports = app;
