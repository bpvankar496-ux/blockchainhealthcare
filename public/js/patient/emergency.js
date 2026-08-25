// patient/emergency.js
// Emergency profile (blood group, allergies, conditions, emergency
// contact) + a QR code that encodes it as plain text — works even
// offline since the profile is cached to localStorage the moment it
// loads, and QRCode.js draws the code entirely client-side.

async function openEmergencyProfile() {
  let profile = {};
  try {
    if (navigator.onLine) {
      const res = await fetch(`/api/profile/${encodeURIComponent(currentUser.email)}`);
      const data = await res.json();
      if (data.success) {
        profile = data.data;
        localStorage.setItem('cachedEmergencyProfile', JSON.stringify(profile));
      }
    } else {
      const cached = localStorage.getItem('cachedEmergencyProfile');
      if (cached) profile = JSON.parse(cached);
    }
  } catch (err) {
    const cached = localStorage.getItem('cachedEmergencyProfile');
    if (cached) profile = JSON.parse(cached);
  }

  showModal('🚑 Emergency Profile', `
    <p class="text-xs text-slate-400 mb-3">Aa info offline pan available rahe che. Emergency ma koi bhi QR scan kari tamari jaruri details jai shake.</p>
    <div class="grid grid-cols-2 gap-3 mb-3">
      <div>
        <label class="text-xs font-medium text-slate-600">Blood Group</label>
        <input id="em_bloodGroup" value="${profile.bloodGroup || ''}" placeholder="e.g. O+"
          class="input-field w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
      </div>
      <div>
        <label class="text-xs font-medium text-slate-600">Emergency Contact Phone</label>
        <input id="em_contactPhone" value="${profile.emergencyContactPhone || ''}" placeholder="Phone"
          class="input-field w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
      </div>
    </div>
    <label class="text-xs font-medium text-slate-600">Emergency Contact Name</label>
    <input id="em_contactName" value="${profile.emergencyContactName || ''}" placeholder="e.g. Spouse / Parent name"
      class="input-field w-full mt-1 mb-3 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
    <label class="text-xs font-medium text-slate-600">Allergies</label>
    <input id="em_allergies" value="${profile.allergies || ''}" placeholder="e.g. Penicillin, Peanuts"
      class="input-field w-full mt-1 mb-3 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
    <label class="text-xs font-medium text-slate-600">Chronic Conditions</label>
    <input id="em_conditions" value="${profile.chronicConditions || ''}" placeholder="e.g. Diabetes, Asthma"
      class="input-field w-full mt-1 mb-3 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
    <label class="text-xs font-medium text-slate-600">Current Medicines</label>
    <input id="em_medicines" value="${profile.currentMedicines || ''}" placeholder="e.g. Metformin 500mg"
      class="input-field w-full mt-1 mb-4 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
    <button onclick="saveEmergencyProfile()" class="btn-primary w-full font-bold py-2.5 rounded-xl mb-3">
      Save Profile
    </button>
    <div id="emergencyQrWrap" class="flex flex-col items-center border-t border-slate-100 pt-4">
      <canvas id="emergencyQrCanvas"></canvas>
      <p class="text-xs text-slate-400 mt-2 text-center">Scan for this patient's emergency info</p>
    </div>
  `);

  renderEmergencyQr(profile);
}

function renderEmergencyQr(profile) {
  const text = [
    `Name: ${currentUser.name}`,
    `Blood Group: ${profile.bloodGroup || 'N/A'}`,
    `Allergies: ${profile.allergies || 'None listed'}`,
    `Conditions: ${profile.chronicConditions || 'None listed'}`,
    `Current Medicines: ${profile.currentMedicines || 'None listed'}`,
    `Emergency Contact: ${profile.emergencyContactName || 'N/A'} (${profile.emergencyContactPhone || 'N/A'})`
  ].join('\n');
  const canvas = document.getElementById('emergencyQrCanvas');
  if (canvas && window.QRCode) {
    QRCode.toCanvas(canvas, text, { width: 180, margin: 1, color: { dark: '#0f172a' } }, err => {
      if (err) console.log('QR generation failed:', err);
    });
  }
}

async function saveEmergencyProfile() {
  const profile = {
    bloodGroup: document.getElementById('em_bloodGroup').value.trim(),
    allergies: document.getElementById('em_allergies').value.trim(),
    chronicConditions: document.getElementById('em_conditions').value.trim(),
    currentMedicines: document.getElementById('em_medicines').value.trim(),
    emergencyContactName: document.getElementById('em_contactName').value.trim(),
    emergencyContactPhone: document.getElementById('em_contactPhone').value.trim()
  };
  try {
    const res = await fetch(`/api/profile/${encodeURIComponent(currentUser.email)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile)
    });
    const data = await res.json();
    if (data.success) {
      localStorage.setItem('cachedEmergencyProfile', JSON.stringify(profile));
      showToast('Emergency profile saved! ✓', 'green');
      renderEmergencyQr(profile);
    } else {
      showToast('Save failed!', 'red');
    }
  } catch (err) {
    showToast('No internet — profile saved on this device only.', 'yellow');
    localStorage.setItem('cachedEmergencyProfile', JSON.stringify(profile));
    renderEmergencyQr(profile);
  }
}
