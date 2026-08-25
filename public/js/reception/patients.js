// reception/patients.js
// Reception's main patient-facing duty beyond registering (auth/register.js)
// and viewing the shared list (doctor/patients.js) is triaging the
// help/inquiry messages patients send in.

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
