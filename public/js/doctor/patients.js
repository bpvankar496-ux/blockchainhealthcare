// doctor/patients.js
// Loading, rendering, and status/CRUD actions for the patient list. The
// same list is shown to all three roles (filtered server-side by role),
// but the manage actions below (confirm/done/delete) only render for
// doctors — see renderPatients().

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

function renderPatients(patients, isOffline) {
  const list = document.getElementById('patientList');
  if (patients.length === 0) {
    list.innerHTML = '<p class="text-gray-400 text-center col-span-2">No patients found</p>';
    return;
  }
  const statusColors = {
    'Pending': 'bg-yellow-100 text-yellow-700',
    'Confirmed': 'bg-blue-100 text-blue-700',
    'Done': 'bg-green-100 text-green-700',
    'Cancelled': 'bg-red-100 text-red-700'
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
      <p class="text-gray-400 text-xs mt-2">${p.date} at ${p.time}
        ${p.consultationType && p.consultationType !== 'In-clinic' ? `<span class="ml-1 text-xs bg-cyan-50 text-cyan-700 px-2 py-0.5 rounded-full">${p.consultationType === 'Video' ? '🎥' : p.consultationType === 'Audio' ? '📞' : '💬'} ${p.consultationType}</span>` : ''}
        ${p.forName && p.forName !== 'Self' ? `<span class="ml-1 text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">👤 For: ${p.forName}</span>` : ''}
      </p>
      ${p.prescription ? `<p class="text-purple-600 text-xs mt-1">${p.prescription}</p>` : ''}
      ${p.status === 'Confirmed' && (p.consultationType === 'Video' || p.consultationType === 'Audio') && p.roomId ? `
      <button onclick="joinVideoCall('${p.roomId}', '${p.consultationType}')"
        class="w-full mt-2 text-xs bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded-lg font-semibold">
        ${p.consultationType === 'Video' ? '🎥' : '📞'} Join ${p.consultationType} Call
      </button>` : ''}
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
        ${currentUser.role === 'patient' && (p.status === 'Pending' || p.status === 'Confirmed') ? `
        <button onclick="openReschedule('${p._id}', '${p.date}', '${p.time}')"
          class="flex-1 text-xs bg-amber-500 hover:bg-amber-600 text-white py-1 rounded-lg">
          🔁 Reschedule
        </button>
        <button onclick="cancelAppointment('${p._id}')"
          class="flex-1 text-xs bg-red-500 hover:bg-red-600 text-white py-1 rounded-lg">
          ✕ Cancel
        </button>` : ''}
        <button onclick="viewBlockchainHistory('${p._id}', '${p.name}')"
          class="flex-1 text-xs bg-indigo-500 hover:bg-indigo-600 text-white py-1 rounded-lg">
          ⛓️ View Blockchain History
        </button>
      </div>` : ''}
    </div>
  `).join('');
}

async function updateStatus(id, status) {
  try {
    await fetch(`/api/patients/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    showToast(`Status updated to ${status}!`, 'green');
    // Log this status change to blockchain too
    saveBlockchainRecord(id, currentUser.name, 'STATUS_UPDATE', `Status changed to ${status} at ${new Date().toISOString()}`)
      .catch(err => console.log('Blockchain status log failed:', err));
    loadPatients();
    loadStats();
  } catch (err) {
    showToast('Update failed!', 'red');
  }
}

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
