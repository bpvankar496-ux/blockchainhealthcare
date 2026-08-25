// patient/reminders.js
// One combined reminders view: upcoming appointments (pulled live from
// /api/patients, no separate storage needed) + custom reminders the
// patient adds themselves (medicine refills, follow-ups, vaccinations).

async function openReminders() {
  showModal('🔔 Reminders', `
    <div class="mb-4">
      <button onclick="showAddReminderForm()" class="btn-primary w-full font-bold py-2.5 rounded-xl text-sm">
        + Add Reminder
      </button>
    </div>
    <div id="addReminderFormWrap"></div>
    <h3 class="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Upcoming Appointments</h3>
    <div id="upcomingApptList" class="mb-4"><p class="text-slate-400 text-sm">Loading...</p></div>
    <h3 class="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Custom Reminders</h3>
    <div id="customReminderList"><p class="text-slate-400 text-sm">Loading...</p></div>
  `);
  loadReminders();
}

function showAddReminderForm() {
  document.getElementById('addReminderFormWrap').innerHTML = `
    <div class="border border-slate-200 rounded-xl p-3 mb-4">
      <input id="rm_title" placeholder="e.g. Take Metformin"
        class="input-field w-full mb-2 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
      <div class="grid grid-cols-2 gap-2 mb-2">
        <select id="rm_type" class="input-field px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none">
          <option value="Medicine">Medicine</option>
          <option value="Follow-up">Follow-up</option>
          <option value="Vaccination">Vaccination</option>
          <option value="Check-up">Check-up</option>
        </select>
        <select id="rm_frequency" class="input-field px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none">
          <option value="Once">Once</option>
          <option value="Daily">Daily</option>
          <option value="Weekly">Weekly</option>
        </select>
      </div>
      <input id="rm_time" type="time"
        class="input-field w-full mb-2 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
      <input id="rm_notes" placeholder="Notes (optional)"
        class="input-field w-full mb-2 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
      <button onclick="submitReminder()" class="w-full bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold py-2 rounded-lg">
        Save Reminder
      </button>
    </div>
  `;
}

async function submitReminder() {
  const reminder = {
    patientEmail: currentUser.email,
    title: document.getElementById('rm_title').value.trim(),
    type: document.getElementById('rm_type').value,
    frequency: document.getElementById('rm_frequency').value,
    time: document.getElementById('rm_time').value,
    notes: document.getElementById('rm_notes').value.trim()
  };
  if (!reminder.title) { showToast('Title lakho!', 'yellow'); return; }
  try {
    await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reminder)
    });
    showToast('Reminder set! ✓', 'green');
    document.getElementById('addReminderFormWrap').innerHTML = '';
    loadReminders();
  } catch (err) {
    showToast('Failed to set reminder!', 'red');
  }
}

async function loadReminders() {
  const apptList = document.getElementById('upcomingApptList');
  const customList = document.getElementById('customReminderList');
  const typeIcons = { Medicine: '💊', 'Follow-up': '🔁', Vaccination: '💉', 'Check-up': '🩺' };

  try {
    const res = await fetch(`/api/patients?email=${encodeURIComponent(currentUser.email)}`);
    const data = await res.json();
    const today = new Date().toISOString().split('T')[0];
    const upcoming = (data.data || [])
      .filter(p => p.date >= today && p.status !== 'Cancelled' && p.status !== 'Done')
      .sort((a, b) => a.date.localeCompare(b.date));
    apptList.innerHTML = upcoming.length ? upcoming.map(p => `
      <div class="border-b border-slate-100 py-2 flex justify-between items-center">
        <div>
          <p class="text-sm font-medium text-slate-800">Dr. ${p.doctor}</p>
          <p class="text-xs text-slate-400">${p.date} at ${p.time}</p>
        </div>
        <span class="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-600 font-semibold">${p.status}</span>
      </div>
    `).join('') : '<p class="text-slate-400 text-sm">No upcoming appointments.</p>';
  } catch (err) {
    apptList.innerHTML = '<p class="text-red-400 text-sm">Failed to load appointments.</p>';
  }

  try {
    const res = await fetch(`/api/reminders?email=${encodeURIComponent(currentUser.email)}`);
    const data = await res.json();
    customList.innerHTML = (data.data && data.data.length) ? data.data.map(r => `
      <div class="border-b border-slate-100 py-2 flex justify-between items-center">
        <div>
          <p class="text-sm font-medium text-slate-800">${typeIcons[r.type] || '🔔'} ${r.title}</p>
          <p class="text-xs text-slate-400">${r.frequency}${r.time ? ' at ' + r.time : ''}${r.notes ? ' — ' + r.notes : ''}</p>
        </div>
        <button onclick="removeReminder('${r._id}')" class="text-xs text-red-500 hover:text-red-700 font-semibold">Done</button>
      </div>
    `).join('') : '<p class="text-slate-400 text-sm">No custom reminders yet.</p>';
  } catch (err) {
    customList.innerHTML = '<p class="text-red-400 text-sm">Failed to load reminders.</p>';
  }
}

async function removeReminder(id) {
  try {
    await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
    showToast('Reminder cleared.', 'green');
    loadReminders();
  } catch (err) {
    showToast('Failed to clear!', 'red');
  }
}
