// patient/appointments.js
// Booking form: populates the doctor dropdown and submits a new
// appointment (works online or queues to IndexedDB when offline).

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
