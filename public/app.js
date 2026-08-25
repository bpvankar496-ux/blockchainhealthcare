// Current User
let currentUser = null;
let currentRole = 'doctor';

// Google Sign-In
window.onload = function () {
  if (window.google) {
    google.accounts.id.initialize({
      client_id: '413728857087-rb1kv75bb7tr04ii76veh0dv5kfe6te8.apps.googleusercontent.com',
      callback: handleGoogleSignIn
    });
    google.accounts.id.renderButton(
      document.getElementById('googleSignInBtn'),
      { theme: 'outline', size: 'large', width: 280 }
    );
  }
};

async function handleGoogleSignIn(response) {
  try {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: response.credential, role: currentRole })
    });
    const data = await res.json();
    if (data.success) {
      currentUser = data.data;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      localStorage.setItem('offlineUser', JSON.stringify(currentUser));
      showToast(`Welcome, ${currentUser.name}!`, 'green');
      showApp();
    } else {
      showToast(data.error || 'Google login failed!', 'red');
    }
  } catch (err) {
    showToast('Google login failed! Check internet.', 'red');
  }
}

// Set Role
function setRole(role) {
  currentRole = role;
  document.getElementById('doctorRoleBtn').classList.toggle('active', role === 'doctor');
  document.getElementById('patientRoleBtn').classList.toggle('active', role === 'patient');
  document.getElementById('receptionRoleBtn').classList.toggle('active', role === 'reception');
  document.getElementById('regSpecialization').classList.toggle('hidden', role !== 'doctor');
  document.getElementById('regPhone').classList.toggle('hidden', role !== 'reception');
}

// Show Register/Login Forms
function showRegister() {
  document.getElementById('loginForm').classList.add('hidden');
  document.getElementById('registerForm').classList.remove('hidden');
}
function showLogin() {
  document.getElementById('registerForm').classList.add('hidden');
  document.getElementById('loginForm').classList.remove('hidden');
}

// Show Main App
async function loadDoctors() {
  try {
    const res = await fetch('/api/doctors');
    const data = await res.json();
    const select = document.getElementById('doctor');
    const noDoctorsMsg = document.getElementById('noDoctorsMsg');
    select.innerHTML = '<option value="">Select Doctor</option>';
    if (data.success && data.data.length > 0) {
      data.data.forEach(doc => {
        const opt = document.createElement('option');
        opt.value = doc.name;
        opt.textContent = `${doc.name} — ${doc.specialization}`;
        select.appendChild(opt);
      });
      noDoctorsMsg.classList.add('hidden');
    } else {
      noDoctorsMsg.classList.remove('hidden');
    }
  } catch (err) {
    console.log('Failed to load doctors:', err);
  }
}

async function contactReception() {
  showModal('Ask Reception', `
    <p class="text-slate-500 text-sm mb-4">Reception ne message mokli tamaru sawal/help puchi shako. Reception jaldi j reply kari dese.</p>
    <textarea id="inquiryInput" rows="4" placeholder="Tamaru message lakho... (jem: 'Mare appointment reschedule karvi chhe')"
      class="input-field w-full px-4 py-2.5 border border-slate-200 rounded-xl mb-4 focus:outline-none"></textarea>
    <button onclick="submitInquiry()" class="btn-primary w-full font-bold py-3 rounded-xl mb-3">
      Send to Reception
    </button>
    <button onclick="viewMyInquiries()" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-2.5 rounded-xl text-sm">
      My Previous Messages
    </button>
  `);
  setTimeout(() => document.getElementById('inquiryInput')?.focus(), 100);
}

async function submitInquiry() {
  const message = document.getElementById('inquiryInput').value.trim();
  if (!message) { showToast('Message lakho!', 'yellow'); return; }
  try {
    await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromEmail: currentUser.email,
        fromName: currentUser.name,
        fromRole: currentUser.role,
        message
      })
    });
    document.querySelector('.fixed.inset-0')?.remove();
    showToast('Reception ne message mokli didhu! ✓', 'green');
  } catch (err) {
    showToast('Message mokalva ma error!', 'red');
  }
}

async function viewMyInquiries() {
  try {
    const res = await fetch(`/api/inquiries?email=${currentUser.email}`);
    const data = await res.json();
    if (data.success && data.data.length > 0) {
      const list = data.data.map(i => `
        <div class="border-b border-slate-100 py-3">
          <p class="text-sm text-slate-800 font-medium">${i.message}</p>
          <p class="text-xs text-slate-400 mt-1">${new Date(i.createdAt).toLocaleString()}</p>
          ${i.reply ? `<div class="bg-blue-50 text-blue-700 text-sm rounded-lg p-2 mt-2">💬 Reception: ${i.reply}</div>`
            : `<span class="text-xs text-amber-500 font-semibold">⏳ Waiting for reply...</span>`}
        </div>
      `).join('');
      showModal('My Messages', `<div class="space-y-1 max-h-96 overflow-y-auto">${list}</div>`);
    } else {
      showModal('My Messages', `<p class="text-slate-500 text-center py-4">Koi message nathi hju.</p>`);
    }
  } catch (err) {
    showToast('Failed to load messages!', 'red');
  }
}

// Reception side: view and reply to all inquiries
async function loadInquiriesForReception() {
  try {
    const res = await fetch('/api/inquiries');
    const data = await res.json();
    const container = document.getElementById('inquiriesList');
    if (!container) return;
    if (data.success && data.data.length > 0) {
      container.innerHTML = data.data.map(i => `
        <div class="card p-4 mb-3">
          <div class="flex justify-between items-start mb-2">
            <div>
              <p class="font-semibold text-slate-800">${i.fromName} <span class="text-xs text-slate-400">(${i.fromRole})</span></p>
              <p class="text-xs text-slate-400">${new Date(i.createdAt).toLocaleString()}</p>
            </div>
            <span class="text-xs font-semibold px-2 py-1 rounded-full ${i.status === 'Open' ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}">${i.status}</span>
          </div>
          <p class="text-sm text-slate-700 mb-2">${i.message}</p>
          ${i.reply ? `<div class="bg-blue-50 text-blue-700 text-sm rounded-lg p-2">💬 ${i.reply}</div>`
            : `<div class="flex gap-2">
                <input id="reply-${i._id}" type="text" placeholder="Reply lakho..." class="input-field flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
                <button onclick="replyToInquiry('${i._id}')" class="bg-blue-500 hover:bg-blue-600 text-white text-sm px-4 rounded-lg font-semibold">Reply</button>
              </div>`}
        </div>
      `).join('');
    } else {
      container.innerHTML = `<p class="text-slate-500 text-center py-4">Koi inquiry nathi hju.</p>`;
    }
  } catch (err) {
    console.log('Failed to load inquiries:', err);
  }
}

async function replyToInquiry(id) {
  const reply = document.getElementById(`reply-${id}`).value.trim();
  if (!reply) { showToast('Reply lakho!', 'yellow'); return; }
  try {
    await fetch(`/api/inquiries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply })
    });
    showToast('Reply sent! ✓', 'green');
    loadInquiriesForReception();
  } catch (err) {
    showToast('Reply failed!', 'red');
  }
}

async function showApp() {
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('mainApp').classList.remove('hidden');
  const roleLabels = { doctor: 'Doctor', patient: 'Patient', reception: 'Reception' };
  document.getElementById('roleTag').textContent = roleLabels[currentUser.role] || currentUser.role;
  document.getElementById('greetName').textContent = currentUser.name || 'there';

  if (currentUser.role === 'patient') {
    document.getElementById('btn-dashboard').classList.add('hidden');
    document.getElementById('quickDashboardBtn').classList.add('hidden');
    document.getElementById('btn-inquiries').classList.add('hidden');
    document.getElementById('btn-register').textContent = 'Book Appointment';
    document.getElementById('quickRegisterLabel').innerHTML = 'Book<br/>Appointment';
    document.getElementById('quickPatientsLabel').innerHTML = 'My<br/>Appointments';
    showTab('register');
  } else if (currentUser.role === 'reception') {
    document.getElementById('btn-dashboard').classList.add('hidden');
    document.getElementById('quickDashboardBtn').classList.add('hidden');
    document.getElementById('btn-register').textContent = 'Register';
    document.getElementById('quickRegisterLabel').innerHTML = 'Register<br/>Patient';
    document.getElementById('quickPatientsLabel').innerHTML = 'Reception<br/>Patients';
    document.getElementById('btn-inquiries').classList.remove('hidden');
    document.getElementById('needHelpQuick').classList.add('hidden');
    document.getElementById('needHelpBanner').classList.add('hidden');
    showTab('register');
  } else {
    document.getElementById('btn-inquiries').classList.add('hidden');
    document.getElementById('needHelpQuick').classList.remove('hidden');
    document.getElementById('needHelpBanner').classList.remove('hidden');
    document.getElementById('btn-dashboard').classList.remove('hidden');
    document.getElementById('quickDashboardBtn').classList.remove('hidden');
    document.getElementById('btn-register').textContent = 'Register';
    document.getElementById('quickRegisterLabel').innerHTML = 'Register<br/>Patient';
    document.getElementById('quickPatientsLabel').innerHTML = 'My<br/>Patients';
    showTab('dashboard');
  }
  updateStatus2();
  loadDoctors();
  loadPatients();
  loadStats();
  const dateInput = document.getElementById('date');
  if (dateInput) dateInput.min = new Date().toISOString().split('T')[0];
}

// Register
async function register() {
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;
  const specialization = currentRole === 'doctor' ? document.getElementById('regSpecialization').value : '';
  const phone = currentRole === 'reception' ? document.getElementById('regPhone').value : '';
  if (!name || !email || !password) { showToast('Badha fields bharo!', 'yellow'); return; }
  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role: currentRole, specialization, phone })
    });
    const data = await res.json();
    if (data.success) {
      showToast('Registered! Login karo!', 'green');
      // Log this account creation to blockchain too (permanent proof of signup)
      fetch('/api/blockchain/log-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: email,
          userName: name,
          eventType: 'ACCOUNT_REGISTERED',
          details: `Role: ${currentRole}, at ${new Date().toISOString()}`
        })
      }).catch(err => console.log('Blockchain signup log failed:', err));
      showLogin();
    } else {
      showToast('' + data.message, 'red');
    }
  } catch (err) {
    showToast('Registration failed!', 'red');
  }
}

// Login
async function login() {
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  if (!email || !password) { showToast('Email ane password bharo!', 'yellow'); return; }

  // Offline login
  if (!navigator.onLine) {
    const savedUser = localStorage.getItem('offlineUser') || localStorage.getItem('currentUser');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      if (user.email === email.trim() && user.password === password.trim()) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        showApp();
        showToast('Offline login!', 'green');
        return;
      } else {
        showToast('Email ya password galat che!', 'red');
        return;
      }
    }
    showToast('Pehla online login karelu hovu joie!', 'red');
    return;
  }

  // Online login
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (data.success) {
      currentUser = data.data;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      localStorage.setItem('offlineUser', JSON.stringify(currentUser));
      // Log this login to blockchain too (permanent proof of access)
      fetch('/api/blockchain/log-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.email,
          userName: currentUser.name,
          eventType: 'LOGIN',
          details: `Role: ${currentUser.role}, at ${new Date().toISOString()}`
        })
      }).catch(err => console.log('Blockchain login log failed:', err));
      showApp();
    } else {
      showToast('Invalid email or password!', 'red');
    }
  } catch (err) {
    showToast('Login failed!', 'red');
  }
}

// Logout
// function logout() {
//   if (!navigator.onLine) {
//     showToast('Offline ma logout nai thay!', 'yellow');
//     return;
//   }
//   currentUser = null;
//   //calStorage.removeItem('currentUser');
//  //ocalStorage.setItem('offlineUser', JSON.stringify({...currentUser}));
//  localStorage.setItem('offlineUser', localStorage.getItem('currentUser'));
//   document.getElementById('mainApp').classList.add('hidden');
//   document.getElementById('loginPage').classList.remove('hidden');
// }

function logout() {
  localStorage.setItem('offlineUser', localStorage.getItem('currentUser'));
  currentUser = null;
  localStorage.removeItem('currentUser');
  document.querySelector('.fixed.inset-0')?.remove();
  document.getElementById('mainApp').classList.add('hidden');
  document.getElementById('loginPage').classList.remove('hidden');
}

// Profile view
function showProfile() {
  const roleLabels = { doctor: 'Doctor', patient: 'Patient', reception: 'Reception' };
  showModal('My Account', `
    <div class="text-center mb-4">
      <div class="w-16 h-16 gradient-brand rounded-full flex items-center justify-center mx-auto mb-3 text-2xl text-white font-bold">
        ${(currentUser.name || '?').charAt(0).toUpperCase()}
      </div>
      <h3 class="font-bold text-lg text-slate-800">${currentUser.name}</h3>
      <span class="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-semibold">${roleLabels[currentUser.role] || currentUser.role}</span>
    </div>
    <div class="space-y-2 mb-5">
      <div class="flex justify-between text-sm border-b border-slate-100 pb-2">
        <span class="text-slate-400">Email</span>
        <span class="text-slate-700 font-medium">${currentUser.email}</span>
      </div>
      ${currentUser.specialization ? `
      <div class="flex justify-between text-sm border-b border-slate-100 pb-2">
        <span class="text-slate-400">Specialization</span>
        <span class="text-slate-700 font-medium">${currentUser.specialization}</span>
      </div>` : ''}
    </div>
    <button onclick="logout()" class="w-full bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-3 rounded-xl">
      🚪 Logout
    </button>
  `);
}

// Auto Login
const savedUser = localStorage.getItem('currentUser');
if (savedUser) {
  currentUser = JSON.parse(savedUser);
  showApp();
}

// Register Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
    .then(() => console.log('Service Worker Registered'))
    .catch(err => console.log('SW Error:', err));
}

// IndexedDB Setup
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('healthcareDB', 1);
    request.onupgradeneeded = e => {
      e.target.result.createObjectStore('offlinePatients', {
        keyPath: 'id', autoIncrement: true
      });
    };
    request.onsuccess = e => resolve(e.target.result);
    request.onerror = e => reject(e);
  });
}

async function saveOffline(patient) {
  const db = await openDB();
  const tx = db.transaction('offlinePatients', 'readwrite');
  tx.objectStore('offlinePatients').add(patient);
}

async function getOfflinePatients() {
  const db = await openDB();
  const tx = db.transaction('offlinePatients', 'readonly');
  return new Promise((resolve, reject) => {
    const request = tx.objectStore('offlinePatients').getAll();
    request.onsuccess = e => resolve(e.target.result);
    request.onerror = e => reject(e);
  });
}

async function clearOfflinePatients() {
  const db = await openDB();
  const tx = db.transaction('offlinePatients', 'readwrite');
  tx.objectStore('offlinePatients').clear();
}

// Load Stats
async function loadStats() {
  if (!navigator.onLine) {
    const cached = localStorage.getItem('cachedStats');
    if (cached) {
      const s = JSON.parse(cached);
      document.getElementById('totalPatients').textContent = s.total;
      document.getElementById('todayPatients').textContent = s.todayPatients;
      document.getElementById('pendingCount').textContent = s.pending;
      document.getElementById('doneCount').textContent = s.done;
      if (s.doctorStats) renderDoctorChart(s.doctorStats);
    }
    return;
  }
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();
    const s = data.data;
    localStorage.setItem('cachedStats', JSON.stringify(s));
    document.getElementById('totalPatients').textContent = s.total;
    document.getElementById('todayPatients').textContent = s.todayPatients;
    document.getElementById('pendingCount').textContent = s.pending;
    document.getElementById('doneCount').textContent = s.done;
    if (s.doctorStats) renderDoctorChart(s.doctorStats);
  } catch (err) {
    console.log('Stats error:', err);
  }
}

// Doctor Chart
function renderDoctorChart(doctorStats) {
  const ctx = document.getElementById('doctorChart').getContext('2d');
  if (window.doctorChartInstance) window.doctorChartInstance.destroy();
  window.doctorChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: doctorStats.map(d => d._id),
      datasets: [{
        label: 'Patients',
        data: doctorStats.map(d => d.count),
        backgroundColor: ['#0ea5e9', '#6366f1', '#10b981', '#f59e0b'],
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
    }
  });
}

// Submit Patient
async function submitPatient(e) {
  e.preventDefault();
  const patient = {
    name: document.getElementById('name').value,
    age: document.getElementById('age').value,
    phone: document.getElementById('phone').value,
    problem: document.getElementById('problem').value,
    doctor: document.getElementById('doctor').value,
    date: document.getElementById('date').value,
    time: document.getElementById('time').value,
    status: 'Pending',
    patientEmail: currentUser.email
  };

  if (navigator.onLine) {
    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patient)
      });
      const data = await res.json();
      if (data.success) {
        showToast('Patient saved successfully!', 'green');

        // Also save this registration to the blockchain (permanent, tamper-proof entry #1 for this patient)
        try {
          const bcRes = await fetch('/api/blockchain/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              patientId: data.data._id,
              doctorName: patient.doctor || 'Unassigned',
              diagnosis: patient.problem,
              prescription: 'Registered — appointment ' + patient.date + ' ' + patient.time
            })
          });
          const bcData = await bcRes.json();
          if (bcRes.ok && bcData.success) {
            showToast('Registration also saved to blockchain ✓', 'green');
          } else {
            console.log('Blockchain registration save failed:', bcData.error || bcData);
          }
        } catch (err) {
          console.log('Blockchain registration save error:', err);
        }

        loadPatients();
        loadStats();
        document.getElementById('patientForm').reset();
      } else {
        showToast(data.error || 'Save failed!', 'red');
      }
    } catch (err) {
      await saveOffline(patient);
      showToast('Saved offline!', 'yellow');
      document.getElementById('patientForm').reset();
    }
  } else {
    await saveOffline(patient);
    showToast('No internet! Saved offline.', 'yellow');
    document.getElementById('patientForm').reset();
  }
}

// Search
async function searchPatients() {
  const q = document.getElementById('searchInput').value.trim();
  if (!q) { loadPatients(); return; }
  if (!navigator.onLine) {
    showToast('Search needs internet!', 'yellow');
    return;
  }
  try {
    const res = await fetch(`/api/search?q=${q}`);
    const data = await res.json();
    renderPatients(data.data, false);
  } catch (err) {
    console.log('Search error:', err);
  }
}

// Update Status
async function updateStatus(id, status) {
  try {
    await fetch(`/api/patients/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    showToast(`Status updated to ${status}!`, 'green');
    // Log this status change to blockchain too
    fetch('/api/blockchain/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: id,
        doctorName: currentUser.name,
        diagnosis: 'STATUS_UPDATE',
        prescription: `Status changed to ${status} at ${new Date().toISOString()}`
      })
    }).catch(err => console.log('Blockchain status log failed:', err));
    loadPatients();
    loadStats();
  } catch (err) {
    showToast('Update failed!', 'red');
  }
}

// Delete Patient
function deletePatient(id) {
  showModal('Delete Patient?', `
    <p class="text-slate-500 mb-5">Aa patient no record permanently delete thai jashe. Aa action pacha lai shakay nahi.</p>
    <div class="flex gap-3">
      <button onclick="document.querySelector('.fixed.inset-0')?.remove()"
        class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-3 rounded-xl">
        Cancel
      </button>
      <button onclick="confirmDeletePatient('${id}')"
        class="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-xl">
        Yes, Delete
      </button>
    </div>
  `);
}

async function confirmDeletePatient(id) {
  document.querySelector('.fixed.inset-0')?.remove();
  try {
    await fetch(`/api/patients/${id}`, { method: 'DELETE' });
    showToast('Patient deleted!', 'red');
    loadPatients();
    loadStats();
  } catch (err) {
    showToast('Delete failed!', 'red');
  }
}

// Add Prescription
function addPrescription(id) {
  showModal('Add Prescription', `
    <textarea id="rxInput" rows="4" placeholder="Enter prescription / medicines / instructions..."
      class="input-field w-full px-4 py-2.5 border border-slate-200 rounded-xl mb-4 focus:outline-none"></textarea>
    <button onclick="submitPrescription('${id}')"
      class="btn-primary w-full font-bold py-3 rounded-xl">
      Save Prescription
    </button>
  `);
  setTimeout(() => document.getElementById('rxInput')?.focus(), 100);
}

async function submitPrescription(id) {
  const prescription = document.getElementById('rxInput').value.trim();
  if (!prescription) { showToast('Prescription khali na rakho!', 'yellow'); return; }
  document.querySelector('.fixed.inset-0')?.remove();
  try {
    // Save to MongoDB
    const res = await fetch(`/api/patients/${id}/prescription`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prescription })
    });
    const data = await res.json();
    if (data.success) {
      // Save to Blockchain
      const patient = data.data;
      try {
        const bcRes = await fetch('/api/blockchain/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            patientId: patient._id,
            doctorName: currentUser.name,
            diagnosis: patient.problem || 'N/A',
            prescription: prescription
          })
        });
        const bcData = await bcRes.json();
        if (bcRes.ok && bcData.success) {
          showToast('Prescription added & saved to blockchain! ✓', 'green');
        } else {
          console.log('Blockchain save failed:', bcData.error || bcData);
          showToast('Prescription saved (blockchain sync failed: ' + (bcData.error || 'unknown error') + ')', 'yellow');
        }
      } catch (err) {
        console.log('Blockchain save error:', err);
        showToast('Prescription saved (blockchain sync failed)', 'yellow');
      }
      loadPatients();
    }
  } catch (err) {
    showToast('Failed!', 'red');
  }
}

// View Blockchain History
async function viewBlockchainHistory(patientId, patientName) {
  if (!navigator.onLine) {
    showToast('Need internet to view blockchain history!', 'yellow');
    return;
  }
  try {
    const res = await fetch(`/api/blockchain/history/${patientId}`);
    const data = await res.json();
    if (data.success && data.data.length > 0) {
      let historyHTML = `<h3 class="font-bold text-lg mb-4">📋 ${patientName}'s Blockchain History</h3>`;
      historyHTML += '<div class="space-y-3">';
      data.data.forEach(record => {
        const date = new Date(record.timestamp * 1000).toLocaleString();
        historyHTML += `
          <div class="bg-gray-50 p-3 rounded-lg border-l-4 border-sky-400">
            <p class="font-semibold text-sm">Doctor: ${record.doctorName}</p>
            <p class="text-sm text-gray-700">Diagnosis: ${record.diagnosis}</p>
            <p class="text-sm text-purple-600">Rx: ${record.prescription}</p>
            <p class="text-xs text-gray-400 mt-1">📅 ${date}</p>
          </div>
        `;
      });
      historyHTML += '</div>';
      showModal('Blockchain History', historyHTML);
    } else {
      showToast('No blockchain records found!', 'yellow');
    }
  } catch (err) {
    showToast('Failed to fetch blockchain history!', 'red');
    console.log('Blockchain history error:', err);
  }
}

// Modal
function showModal(title, content) {
  const modal = document.createElement('div');
  modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
  modal.innerHTML = `
    <div class="bg-white rounded-xl p-6 max-w-md w-full max-h-96 overflow-y-auto">
      <div class="flex justify-between items-center mb-4">
        <h2 class="font-bold text-xl">${title}</h2>
        <button onclick="this.closest('.fixed').remove()" class="text-gray-500 hover:text-gray-700 text-2xl">×</button>
      </div>
      <div class="text-gray-700">${content}</div>
    </div>
  `;
  document.body.appendChild(modal);
}

// Load Patients
async function loadPatients() {
  if (!navigator.onLine) {
    const cached = localStorage.getItem('cachedPatients');
    if (cached) renderPatients(JSON.parse(cached), false);
    else loadOfflinePatients();
    return;
  }
  try {
    let url = '/api/patients';
    if (currentUser.role === 'patient') {
      url = `/api/patients?email=${currentUser.email}`;
    } else if (currentUser.role === 'doctor') {
      url = `/api/patients?doctor=${encodeURIComponent(currentUser.name)}`;
    }
    // reception role sees everyone — no filter
    const res = await fetch(url);
    const data = await res.json();
    localStorage.setItem('cachedPatients', JSON.stringify(data.data));
    renderPatients(data.data, false);
  } catch (err) {
    const cached = localStorage.getItem('cachedPatients');
    if (cached) renderPatients(JSON.parse(cached), false);
    else loadOfflinePatients();
  }
}

async function loadOfflinePatients() {
  const patients = await getOfflinePatients();
  renderPatients(patients, true);
}

// Render Patients
function renderPatients(patients, isOffline) {
  const list = document.getElementById('patientList');
  if (patients.length === 0) {
    list.innerHTML = '<p class="text-gray-400 text-center col-span-2">No patients found</p>';
    return;
  }
  const statusColors = {
    'Pending': 'bg-yellow-100 text-yellow-700',
    'Confirmed': 'bg-blue-100 text-blue-700',
    'Done': 'bg-green-100 text-green-700'
  };
  list.innerHTML = patients.map(p => `
    <div class="bg-white rounded-xl p-4 shadow border-l-4 ${isOffline ? 'border-yellow-400' : 'border-sky-400'}">
      <div class="flex justify-between items-center mb-2">
        <h3 class="font-bold text-gray-800 text-lg">${p.name}</h3>
        <span class="text-xs px-2 py-1 rounded-full ${isOffline ? 'bg-yellow-100 text-yellow-700' : (statusColors[p.status] || 'bg-gray-100 text-gray-700')}">
          ${isOffline ? 'Offline' : p.status}
        </span>
      </div>
      <p class="text-gray-500 text-sm">Age: ${p.age} | ${p.phone}</p>
      <p class="text-gray-600 mt-1">${p.problem}</p>
      <p class="text-gray-600"> ${p.doctor}</p>
      <p class="text-gray-400 text-xs mt-2">${p.date} at ${p.time}</p>
      ${p.prescription ? `<p class="text-purple-600 text-xs mt-1">${p.prescription}</p>` : ''}
      ${!isOffline && currentUser.role === 'doctor' ? `
      <div class="flex gap-2 mt-3 flex-wrap">
        <button onclick="updateStatus('${p._id}', 'Confirmed')"
          class="flex-1 text-xs bg-blue-500 hover:bg-blue-600 text-white py-1 rounded-lg">
          Confirm
        </button>
        <button onclick="updateStatus('${p._id}', 'Done')"
          class="flex-1 text-xs bg-green-500 hover:bg-green-600 text-white py-1 rounded-lg">
          Done
        </button>
        <button onclick="addPrescription('${p._id}')"
          class="flex-1 text-xs bg-purple-500 hover:bg-purple-600 text-white py-1 rounded-lg">
          Rx
        </button>
        <button onclick="viewBlockchainHistory('${p._id}', '${p.name}')"
          class="flex-1 text-xs bg-indigo-500 hover:bg-indigo-600 text-white py-1 rounded-lg">
          ⛓️ View Blockchain History
        </button>
        <button onclick="deletePatient('${p._id}')"
          class="flex-1 text-xs bg-red-500 hover:bg-red-600 text-white py-1 rounded-lg">
          Del
        </button>
      </div>` : ''}
      ${!isOffline && (currentUser.role === 'patient' || currentUser.role === 'reception') ? `
      <div class="flex gap-2 mt-3 flex-wrap">
        <button onclick="viewBlockchainHistory('${p._id}', '${p.name}')"
          class="flex-1 text-xs bg-indigo-500 hover:bg-indigo-600 text-white py-1 rounded-lg">
          ⛓️ View Blockchain History
        </button>
      </div>` : ''}
    </div>
  `).join('');
}

// Auto Sync
window.addEventListener('online', async () => {
  updateStatus2();
  showToast('Back online! Syncing...', 'blue');
  const offlinePatients = await getOfflinePatients();
  if (offlinePatients.length > 0) {
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patients: offlinePatients })
      });
      const data = await res.json();
      if (data.success) {
        await clearOfflinePatients();
        showToast(`${data.synced} patients synced!`, 'green');
        loadPatients();
        loadStats();
      }
    } catch (err) {
      console.log('Sync failed:', err);
    }
  }
});

window.addEventListener('offline', () => {
  updateStatus2();
  showToast('Gone offline! Saving locally.', 'yellow');
});

function updateStatus2() {
  const indicator = document.getElementById('statusIndicator');
  const statusText = document.getElementById('statusText');
  if (navigator.onLine) {
    indicator.className = 'w-3 h-3 rounded-full bg-green-400';
    statusText.textContent = 'Online';
    statusText.className = 'text-green-300 font-semibold text-sm';
  } else {
    indicator.className = 'w-3 h-3 rounded-full bg-yellow-400';
    statusText.textContent = 'Offline';
    statusText.className = 'text-yellow-300 font-semibold text-sm';
  }
}

// Toast
function showToast(message, color) {
  const colors = {
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    blue: 'bg-blue-500',
    red: 'bg-red-500'
  };
  const toast = document.createElement('div');
  toast.className = `fixed bottom-4 right-4 ${colors[color]} text-white px-6 py-3 rounded-xl shadow-lg z-50`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// Dark Mode
function toggleDarkMode() {
  document.documentElement.classList.toggle('dark');
  const btn = document.getElementById('darkModeBtn');
  btn.textContent = document.documentElement.classList.contains('dark') ? '' : '';
}

// Tab Switch
function showTab(tab) {
  document.getElementById('dashboardTab').classList.add('hidden');
  document.getElementById('registerTab').classList.add('hidden');
  document.getElementById('patientsTab').classList.add('hidden');
  document.getElementById('inquiriesTab').classList.add('hidden');
  document.getElementById(tab + 'Tab').classList.remove('hidden');
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  document.getElementById('btn-' + tab).classList.add('active');
  if (tab === 'inquiries') loadInquiriesForReception();
}

// Init
document.getElementById('patientForm').addEventListener('submit', submitPatient);
document.getElementById('searchInput').addEventListener('input', searchPatients);
updateStatus2();
loadPatients();
loadStats();