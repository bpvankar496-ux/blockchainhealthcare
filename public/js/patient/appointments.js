// patient/appointments.js
// Booking form: populates the doctor dropdown and submits a new
// appointment (works online or queues to IndexedDB when offline).
// Also covers self-service reschedule/cancel for a patient's own
// upcoming appointments (rendered in "My Appointments" — patients.js
// draws the cards, these two flows live here since they're patient-only).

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
    patientEmail: currentUser.email,
    consultationType: document.getElementById('consultationType')?.value || 'In-clinic',
    forName: document.getElementById('forName')?.value || 'Self'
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
          const { ok, data: bcData } = await saveBlockchainRecord(
            data.data._id,
            patient.doctor || 'Unassigned',
            patient.problem,
            'Registered — appointment ' + patient.date + ' ' + patient.time
          );
          if (ok && bcData.success) {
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

// ---- Reschedule ----
function openReschedule(id, currentDate, currentTime) {
  showModal('Reschedule Appointment', `
    <p class="text-slate-500 text-sm mb-4">Navi tarikh ane samay pasand karo. Reschedule pachi appointment pachi thi doctor ni Pending confirmation mate rahese.</p>
    <label class="text-sm font-medium text-slate-600">New Date</label>
    <input id="rescheduleDate" type="date" value="${currentDate}"
      class="input-field w-full mt-1 mb-3 px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none"/>
    <label class="text-sm font-medium text-slate-600">New Time</label>
    <input id="rescheduleTime" type="time" value="${currentTime}"
      class="input-field w-full mt-1 mb-4 px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none"/>
    <div class="flex gap-3">
      <button onclick="document.querySelector('.fixed.inset-0')?.remove()"
        class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-3 rounded-xl">
        Cancel
      </button>
      <button onclick="submitReschedule('${id}')"
        class="flex-1 btn-primary font-semibold py-3 rounded-xl">
        Confirm New Time
      </button>
    </div>
  `);
  const dateInput = document.getElementById('rescheduleDate');
  if (dateInput) dateInput.min = new Date().toISOString().split('T')[0];
}

async function submitReschedule(id) {
  const date = document.getElementById('rescheduleDate').value;
  const time = document.getElementById('rescheduleTime').value;
  if (!date || !time) { showToast('Tarikh ane samay bannne pasand karo!', 'yellow'); return; }
  try {
    const res = await fetch(`/api/patients/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, time })
    });
    const data = await res.json();
    if (data.success) {
      document.querySelector('.fixed.inset-0')?.remove();
      showToast('Appointment rescheduled! Doctor confirm karse.', 'green');
      saveBlockchainRecord(id, data.data.doctor || 'Unassigned', 'RESCHEDULE', `Rescheduled to ${date} ${time}`)
        .catch(err => console.log('Blockchain reschedule log failed:', err));
      loadPatients();
      loadStats();
    } else {
      showToast(data.error || 'Reschedule failed!', 'red');
    }
  } catch (err) {
    showToast('Reschedule failed! Check internet.', 'red');
  }
}

// ---- Cancel ----
function cancelAppointment(id) {
  showModal('Cancel Appointment?', `
    <p class="text-slate-500 mb-5">Aa appointment cancel thai jashe. Naveesari hoy to pachi thi navu book kari shakay.</p>
    <div class="flex gap-3">
      <button onclick="document.querySelector('.fixed.inset-0')?.remove()"
        class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-3 rounded-xl">
        No, Keep It
      </button>
      <button onclick="confirmCancelAppointment('${id}')"
        class="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-xl">
        Yes, Cancel
      </button>
    </div>
  `);
}

async function confirmCancelAppointment(id) {
  document.querySelector('.fixed.inset-0')?.remove();
  try {
    const res = await fetch(`/api/patients/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Cancelled' })
    });
    const data = await res.json();
    if (data.success) {
      showToast('Appointment cancelled.', 'red');
      saveBlockchainRecord(id, data.data.doctor || 'Unassigned', 'CANCEL', `Cancelled at ${new Date().toISOString()}`)
        .catch(err => console.log('Blockchain cancel log failed:', err));
      loadPatients();
      loadStats();
    } else {
      showToast(data.error || 'Cancel failed!', 'red');
    }
  } catch (err) {
    showToast('Cancel failed! Check internet.', 'red');
  }
}
