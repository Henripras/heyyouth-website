/* =============================================
   HEY YOUTH! — Backend Server Setup
   ============================================= */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

const certificateAllowedOrigins = (process.env.CERTIFICATE_ALLOWED_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin: certificateAllowedOrigins.length > 0 ? certificateAllowedOrigins : false,
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

function requireCertificateApiToken(req, res, next) {
  const apiToken = process.env.CERTIFICATE_API_TOKEN;
  if (!apiToken || (req.headers.authorization || '') !== `Bearer ${apiToken}`) {
    return res.status(401).json({ message: 'Unauthorized.' });
  }
  return next();
}

/* =============================================
   DATABASE CONNECTION & SCHEMA
   ============================================= */

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/heyyouth';
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Successfully connected to MongoDB.');
    seedMockData();
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
  });

const certificateSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, index: true },
  name: { type: String, required: true },
  role: { type: String, default: 'Participant' },
  eventName: { type: String, required: true },
  issueDate: { type: String, required: true },
  certificateNumber: { type: String, required: true, unique: true }
}, { timestamps: true });

const Certificate = mongoose.model('Certificate', certificateSchema);

async function seedMockData() {
  try {
    const count = await Certificate.countDocuments();
    if (count === 0) {
      console.log('Seeding mock certificates...');
      await Certificate.create([
        {
          email: 'peserta@heyyouth.org',
          name: 'Budi Santoso',
          role: 'Participant',
          eventName: 'HeyYouth Digital Summit 2026',
          issueDate: '18 Juli 2026',
          certificateNumber: 'HY-DS26-0001'
        },
        {
          email: 'speaker@heyyouth.org',
          name: 'Jane Doe',
          role: 'Speaker',
          eventName: 'HeyYouth Digital Summit 2026',
          issueDate: '18 Juli 2026',
          certificateNumber: 'HY-DS26-0002'
        }
      ]);
      console.log('Mock certificates seeded successfully.');
    }
  } catch (err) {
    console.error('Error seeding mock data:', err);
  }
}

/* =============================================
   API ROUTES
   ============================================= */

app.get('/api/certificates', requireCertificateApiToken, async (req, res) => {
  const email = req.query.email;
  if (!email) {
    return res.status(400).json({ message: 'Email query parameter is required.' });
  }

  try {
    const cert = await Certificate.findOne({ email: email.toLowerCase() });
    if (!cert) {
      return res.status(404).json({ message: 'Certificate not found for this email.' });
    }
    res.json(cert);
  } catch (err) {
    console.error('Error fetching certificate:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

app.post('/api/certificates', requireCertificateApiToken, async (req, res) => {
  const { email, name, role, eventName, issueDate, certificateNumber } = req.body;

  if (!email || !name || !eventName || !issueDate || !certificateNumber) {
    return res.status(400).json({ message: 'Missing required fields.' });
  }

  try {
    const newCert = new Certificate({
      email,
      name,
      role,
      eventName,
      issueDate,
      certificateNumber
    });
    await newCert.save();
    res.status(201).json(newCert);
  } catch (err) {
    console.error('Error creating certificate:', err);
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Certificate number must be unique.' });
    }
    res.status(500).json({ message: 'Internal server error.' });
  }
});

app.get('/', (req, res) => {
  res.send('HeyYouth API is running...');
});

const shareHandler = require('../api/share');
app.get('/api/share', (req, res) => {
  return shareHandler(req, res);
});

/* =============================================
   START SERVER
   ============================================= */

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
