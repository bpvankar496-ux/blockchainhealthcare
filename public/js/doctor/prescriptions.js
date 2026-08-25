// doctor/prescriptions.js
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
        const { ok, data: bcData } = await saveBlockchainRecord(patient._id, currentUser.name, patient.problem || 'N/A', prescription);
        if (ok && bcData.success) {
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
