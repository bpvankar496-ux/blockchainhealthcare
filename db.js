import dns from 'dns';
// System DNS is failing to resolve MongoDB Atlas's special SRV address.
// Force Node.js to use Google's DNS servers instead — fixes ECONNREFUSED on querySrv.
dns.setServers(['8.8.8.8', '8.8.4.4']);

import mongoose from 'mongoose';

const MONGO_URI = process.env.MONGO_URI;

// mongoose.connect(MONGO_URI)
//   .then(() => console.log('MongoDB Connected'))
//   .catch(err => console.log('MongoDB Error:', err));


mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 5000,
  family: 4
})
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.log('MongoDB Error:', err));

const patientSchema = new mongoose.Schema({
  name: String,
  age: Number,
  phone: String,
  problem: String,
  doctor: String,
  date: String,
  time: String,
  status: { type: String, default: 'Pending' },
  prescription: { type: String, default: '' },
  patientEmail: { type: String, default: '' },
  checkupDays: { type: Number, default: 0 },
  nextCheckup: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const Patient = mongoose.model('Patient', patientSchema);

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: { type: String, enum: ['doctor', 'patient', 'reception'] },
  specialization: { type: String, default: '' },
  phone: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

const inquirySchema = new mongoose.Schema({
  fromEmail: String,
  fromName: String,
  fromRole: String,
  message: String,
  reply: { type: String, default: '' },
  status: { type: String, enum: ['Open', 'Replied'], default: 'Open' },
  createdAt: { type: Date, default: Date.now }
});
const Inquiry = mongoose.model('Inquiry', inquirySchema);

export { Patient, User, Inquiry };