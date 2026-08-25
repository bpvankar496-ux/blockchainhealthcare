import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { Patient, User, Inquiry, FamilyMember, HealthRecord, Reminder } from './db.js';
import { OAuth2Client } from 'google-auth-library';
const googleClient = new OAuth2Client('413728857087-rb1kv75bb7tr04ii76veh0dv5kfe6te8.apps.googleusercontent.com');
import { addPatientRecord, getPatientHistory } from './blockchain.js';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Reception Inquiry System
app.post('/api/inquiries', async (req, res) => {
  try {
    const { fromEmail, fromName, fromRole, message } = req.body;
    const inquiry = new Inquiry({ fromEmail, fromName, fromRole, message });
    await inquiry.save();
    res.json({ success: true, data: inquiry });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/inquiries', async (req, res) => {
  try {
    const { email } = req.query;
    const query = email ? { fromEmail: email } : {};
    const inquiries = await Inquiry.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: inquiries });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.patch('/api/inquiries/:id', async (req, res) => {
  try {
    const { reply } = req.body;
    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { reply, status: 'Replied' },
      { new: true }
    );
    res.json({ success: true, data: inquiry });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/reception', async (req, res) => {
  try {
    const staff = await User.find({ role: 'reception' }, 'name email phone');
    res.json({ success: true, data: staff });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/doctors', async (req, res) => {
  try {
    const doctors = await User.find({ role: 'doctor' }, 'name specialization').sort({ name: 1 });
    res.json({ success: true, data: doctors.map(d => ({ name: d.name, specialization: d.specialization || 'General' })) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/patients', async (req, res) => {
  try {
    const { email, doctor } = req.query;
    const query = {};
    if (email) query.patientEmail = email;
    if (doctor) query.doctor = doctor;
    const patients = await Patient.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: patients });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const total = await Patient.countDocuments();
    const pending = await Patient.countDocuments({ status: 'Pending' });
    const confirmed = await Patient.countDocuments({ status: 'Confirmed' });
    const done = await Patient.countDocuments({ status: 'Done' });
    const today = new Date().toISOString().split('T')[0];
    const todayPatients = await Patient.countDocuments({ date: today });
    const doctorStats = await Patient.aggregate([
      { $group: { _id: '$doctor', count: { $sum: 1 } } }
    ]);
    res.json({ success: true, data: { total, pending, confirmed, done, todayPatients, doctorStats } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/patients', async (req, res) => {
  try {
    const { date } = req.body;
    if (date) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const appointmentDate = new Date(date);
      if (appointmentDate < today) {
        return res.status(400).json({ success: false, error: 'Appointment date aajni tarikh pehla ni na hovi joie!' });
      }
    }
    const patient = new Patient(req.body);
    // Video/Audio consultations get a free, private Jitsi Meet room
    // auto-generated at booking time — no external API key needed.
    if (patient.consultationType === 'Video' || patient.consultationType === 'Audio') {
      patient.roomId = `healthcarepro-${patient._id}-${Date.now().toString(36)}`;
    }
    await patient.save();
    res.json({ success: true, data: patient });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.patch('/api/patients/:id', async (req, res) => {
  try {
    const { status, checkupDays, nextCheckup, date, time } = req.body;

    // Reschedule: if a new date/time is sent, validate it's not in the past
    if (date) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const newDate = new Date(date);
      if (newDate < today) {
        return res.status(400).json({ success: false, error: 'Naye tarikh aajni tarikh pehla ni na hovi joie!' });
      }
    }

    const update = {};
    if (status !== undefined) update.status = status;
    if (checkupDays !== undefined) update.checkupDays = checkupDays;
    if (nextCheckup !== undefined) update.nextCheckup = nextCheckup;
    if (date !== undefined) update.date = date;
    if (time !== undefined) update.time = time;
    // Rescheduling an already-confirmed slot sends it back to Pending
    // so the doctor re-confirms the new time.
    if ((date || time) && status === undefined) update.status = 'Pending';

    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true }
    );
    res.json({ success: true, data: patient });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/search', async (req, res) => {
  try {
    const { q } = req.query;
    const patients = await Patient.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
        { problem: { $regex: q, $options: 'i' } }
      ]
    });
    res.json({ success: true, data: patients });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/sync', async (req, res) => {
  try {
    const { patients } = req.body;
    const saved = await Patient.insertMany(patients);
    res.json({ success: true, synced: saved.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/patients/:id', async (req, res) => {
  try {
    await Patient.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.patch('/api/patients/:id/prescription', async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { prescription: req.body.prescription },
      { new: true }
    );
    res.json({ success: true, data: patient });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/auth/google', async (req, res) => {
  try {
    const { credential, role } = req.body;
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: '413728857087-rb1kv75bb7tr04ii76veh0dv5kfe6te8.apps.googleusercontent.com'
    });
    const payload = ticket.getPayload();
    const email = payload.email;
    const name = payload.name;

    let user = await User.findOne({ email });
    if (!user) {
      // First time signing in with this Google account — create an account with the role they picked on the login screen
      user = new User({ name, email, password: 'google-oauth', role: role || 'patient', specialization: '' });
      await user.save();
    }
    res.json({ success: true, data: user });
  } catch (err) {
    console.error('Google auth error:', err);
    res.status(401).json({ success: false, error: 'Google verification failed' });
  }
});

app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, role, specialization, phone } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.json({ success: false, message: 'Email already exists' });
    const user = new User({ name, email, password, role, specialization: specialization || '', phone: phone || '' });
    await user.save();
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email, password });
    if (!user) return res.json({ success: false, message: 'Invalid credentials' });
    const userData = { _id: user._id, name: user.name, email: user.email, password: user.password, role: user.role };
    res.json({ success: true, data: userData });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/blockchain/log-event', async (req, res) => {
  try {
    const { userId, userName, eventType, details } = req.body;
    const receipt = await addPatientRecord(userId, userName, eventType, details);
    res.json({ success: true, message: 'Event logged to blockchain!', ...receipt });
  } catch (err) {
    console.error('Blockchain event log error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/blockchain/save', async (req, res) => {
  try {
    const { patientId, doctorName, diagnosis, prescription } = req.body;
    const receipt = await addPatientRecord(patientId, doctorName, diagnosis, prescription);
    res.json({ success: true, message: 'Saved to blockchain!', ...receipt });
  } catch (err) {
    console.error('Blockchain save error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/blockchain/history/:patientId', async (req, res) => {
  try {
    const history = await getPatientHistory(req.params.patientId);
    res.json({ success: true, data: history });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ================= Emergency Profile =================
// Patient's blood group / allergies / conditions / emergency contact —
// lives on the User doc so it's available the moment they log in
// (and gets cached client-side for offline access).
app.get('/api/profile/:email', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.patch('/api/profile/:email', async (req, res) => {
  try {
    const { bloodGroup, allergies, chronicConditions, currentMedicines, emergencyContactName, emergencyContactPhone, phone } = req.body;
    const update = {};
    if (bloodGroup !== undefined) update.bloodGroup = bloodGroup;
    if (allergies !== undefined) update.allergies = allergies;
    if (chronicConditions !== undefined) update.chronicConditions = chronicConditions;
    if (currentMedicines !== undefined) update.currentMedicines = currentMedicines;
    if (emergencyContactName !== undefined) update.emergencyContactName = emergencyContactName;
    if (emergencyContactPhone !== undefined) update.emergencyContactPhone = emergencyContactPhone;
    if (phone !== undefined) update.phone = phone;
    const user = await User.findOneAndUpdate({ email: req.params.email }, update, { new: true });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ================= Family Members =================
app.get('/api/family', async (req, res) => {
  try {
    const { email } = req.query;
    const members = await FamilyMember.find({ ownerEmail: email }).sort({ createdAt: -1 });
    res.json({ success: true, data: members });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/family', async (req, res) => {
  try {
    const member = new FamilyMember(req.body);
    await member.save();
    res.json({ success: true, data: member });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/family/:id', async (req, res) => {
  try {
    await FamilyMember.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ================= My Health Vault =================
app.get('/api/health-records', async (req, res) => {
  try {
    const { email } = req.query;
    const records = await HealthRecord.find({ patientEmail: email }).sort({ createdAt: -1 });
    res.json({ success: true, data: records });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/health-records', async (req, res) => {
  try {
    const record = new HealthRecord(req.body);
    await record.save();
    res.json({ success: true, data: record });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/health-records/:id', async (req, res) => {
  try {
    await HealthRecord.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ================= Reminders =================
app.get('/api/reminders', async (req, res) => {
  try {
    const { email } = req.query;
    const reminders = await Reminder.find({ patientEmail: email, active: true }).sort({ createdAt: -1 });
    res.json({ success: true, data: reminders });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/reminders', async (req, res) => {
  try {
    const reminder = new Reminder(req.body);
    await reminder.save();
    res.json({ success: true, data: reminder });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/reminders/:id', async (req, res) => {
  try {
    await Reminder.findByIdAndUpdate(req.params.id, { active: false });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});