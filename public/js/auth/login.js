// auth/login.js
// Owns the shared app state (currentUser / currentRole) since this is the
// first auth file loaded — every other module reads these two globals.
let currentUser = null;
let currentRole = 'doctor';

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
      // Permanent proof of access
      logBlockchainEvent(currentUser.email, currentUser.name, 'LOGIN', `Role: ${currentUser.role}, at ${new Date().toISOString()}`);
      showApp();
    } else {
      showToast('Invalid email or password!', 'red');
    }
  } catch (err) {
    showToast('Login failed!', 'red');
  }
}

function logout() {
  localStorage.setItem('offlineUser', localStorage.getItem('currentUser'));
  currentUser = null;
  localStorage.removeItem('currentUser');
  document.querySelector('.fixed.inset-0')?.remove();
  document.getElementById('mainApp').classList.add('hidden');
  document.getElementById('loginPage').classList.remove('hidden');
}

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

// Sets up the app shell for whichever role just logged in, then kicks off
// the initial data loads for that role.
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
    document.getElementById('patientQuickGrid').classList.remove('hidden');
    document.getElementById('consultationTypeWrap').classList.remove('hidden');
    document.getElementById('forFamilyWrap').classList.remove('hidden');
    loadFamilyDropdown();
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

// Auto login on page (re)load if a session was saved.
const savedUser = localStorage.getItem('currentUser');
if (savedUser) {
  currentUser = JSON.parse(savedUser);
  showApp();
}
