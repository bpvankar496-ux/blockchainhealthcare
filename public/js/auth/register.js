// auth/register.js
function setRole(role) {
  currentRole = role;
  document.getElementById('doctorRoleBtn').classList.toggle('active', role === 'doctor');
  document.getElementById('patientRoleBtn').classList.toggle('active', role === 'patient');
  document.getElementById('receptionRoleBtn').classList.toggle('active', role === 'reception');
  document.getElementById('regSpecialization').classList.toggle('hidden', role !== 'doctor');
  document.getElementById('regPhone').classList.toggle('hidden', role !== 'reception');
}

function showRegister() {
  document.getElementById('loginForm').classList.add('hidden');
  document.getElementById('registerForm').classList.remove('hidden');
}
function showLogin() {
  document.getElementById('registerForm').classList.add('hidden');
  document.getElementById('loginForm').classList.remove('hidden');
}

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
      // Permanent proof of signup
      logBlockchainEvent(email, name, 'ACCOUNT_REGISTERED', `Role: ${currentRole}, at ${new Date().toISOString()}`);
      showLogin();
    } else {
      showToast('' + data.message, 'red');
    }
  } catch (err) {
    showToast('Registration failed!', 'red');
  }
}
