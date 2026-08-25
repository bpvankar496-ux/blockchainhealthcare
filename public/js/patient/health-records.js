// patient/health-records.js
// "My Health Vault" — read-only history of every prescription the
// patient's doctors have added, newest first. Pulled straight from
// their appointments (no separate data entry needed).

async function openHealthVault() {
  showModal('📄 My Health Vault', `
    <div id="healthVaultList"><p class="text-slate-400 text-center py-4 text-sm">Loading...</p></div>
  `);
  loadHealthVault();
}

async function loadHealthVault() {
  const list = document.getElementById('healthVaultList');
  try {
    const res = await fetch(`/api/patients?email=${encodeURIComponent(currentUser.email)}`);
    const data = await res.json();

    const records = (data.data || [])
      .filter(p => p.prescription)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    if (records.length === 0) {
      list.innerHTML = '<p class="text-slate-400 text-center py-4 text-sm">No prescriptions yet. They\'ll show up here once a doctor adds one.</p>';
      return;
    }
    list.innerHTML = records.map(r => `
      <div class="border-b border-slate-100 py-3">
        <div class="flex justify-between items-start">
          <p class="text-sm font-semibold text-slate-800">💊 Dr. ${r.doctor}</p>
          <span class="text-xs text-slate-400">${r.date || ''}</span>
        </div>
        <p class="text-xs text-slate-500 mt-1">${r.prescription}</p>
        ${r.forName && r.forName !== 'Self' ? `<span class="text-xs text-purple-600 font-medium">For: ${r.forName}</span>` : ''}
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = '<p class="text-red-400 text-center py-4 text-sm">Failed to load records.</p>';
  }
}
