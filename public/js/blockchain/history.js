// blockchain/history.js
// Read-only view into a patient's tamper-proof blockchain history.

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
