import dns from 'dns';
// System DNS is failing to resolve MongoDB Atlas's special SRV address.
// Force Node.js to use Google's DNS servers instead — fixes ECONNREFUSED on querySrv.
dns.setServers(['8.8.8.8', '8.8.4.4']);

import mongoose from 'mongoose';

const MONGO_URI = process.env.MONGO_URI;

mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 5000,
  family: 4
})
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.log('MongoDB Error:', err));

// ---- Appointments (Patient) ----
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
  // Consultation mode: In-clinic / Video / Audio / Chat
  consultationType: { type: String, default: 'In-clinic' },
  // Free video/audio room id (Jitsi), auto-generated for Video/Audio bookings
  roomId: { type: String, default: '' },
  // Who this appointment is for: 'Self' or a family member's name
  forName: { type: String, default: 'Self' },
  createdAt: { type: Date, default: Date.now }
});

const Patient = mongoose.model('Patient', patientSchema);

// ---- Users (Doctor / Patient / Reception) ----
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: { type: String, enum: ['doctor', 'patient', 'reception'] },
  specialization: { type: String, default: '' },
  phone: { type: String, default: '' },
  // Emergency profile (patients) — shown offline on the Emergency QR card
  bloodGroup: { type: String, default: '' },
  allergies: { type: String, default: '' },
  chronicConditions: { type: String, default: '' },
  currentMedicines: { type: String, default: '' },
  emergencyContactName: { type: String, default: '' },
  emergencyContactPhone: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// ---- Reception Inquiries ----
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

// ---- Family Members ----
// A patient account can manage profiles for family members and book
// appointments / keep records "for" them.
const familyMemberSchema = new mongoose.Schema({
  ownerEmail: { type: String, required: true },
  name: String,
  relation: String,
  age: Number,
  gender: { type: String, default: '' },
  bloodGroup: { type: String, default: '' },
  allergies: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});
const FamilyMember = mongoose.model('FamilyMember', familyMemberSchema);

// ---- My Health Vault (records beyond appointment prescriptions) ----
const healthRecordSchema = new mongoose.Schema({
  patientEmail: { type: String, required: true },
  forName: { type: String, default: 'Self' }, // 'Self' or a family member's name
  type: { type: String, default: 'Other' }, // Prescription / Lab Report / Vaccination / Diagnosis / Allergy / Other
  title: String,
  notes: { type: String, default: '' },
  date: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});
const HealthRecord = mongoose.model('HealthRecord', healthRecordSchema);

// ---- Medicine / Health Reminders ----
const reminderSchema = new mongoose.Schema({
  patientEmail: { type: String, required: true },
  title: String,
  type: { type: String, default: 'Medicine' }, // Medicine / Follow-up / Vaccination / Check-up
  time: { type: String, default: '' },
  frequency: { type: String, default: 'Once' }, // Once / Daily / Weekly
  notes: { type: String, default: '' },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});
const Reminder = mongoose.model('Reminder', reminderSchema);

export { Patient, User, Inquiry, FamilyMember, HealthRecord, Reminder };
