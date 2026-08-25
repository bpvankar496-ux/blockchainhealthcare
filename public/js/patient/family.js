// patient/family.js
// One patient login can manage profiles for family members (parents,
// children, spouse) and book appointments "for" them — see the
// "Appointment For" dropdown in the booking form, populated by
// loadFamilyDropdown() below.

async function openFamilyProfiles() {
  showModal('👨‍👩‍👧 Family Profiles', `
    <div class="mb-4">
      <button onclick="showAddFamilyForm()" class="btn-primary w-full font-bold py-2.5 rounded-xl text-sm">
        + Add Family Member
      </button>
    </div>
    <div id="addFamilyFormWrap"></div>
    <div id="familyList"><p class="text-slate-400 text-center py-4 text-sm">Loading...</p></div>
  `);
  loadFamilyList();
}

function showAddFamilyForm() {
  document.getElementById('addFamilyFormWrap').innerHTML = `
    <div class="border border-slate-200 rounded-xl p-3 mb-4">
      <input id="fm_name" placeholder="Full Name"
        class="input-field w-full mb-2 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
      <div class="grid grid-cols-2 gap-2 mb-2">
        <select id="fm_relation" class="input-field px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none">
          <option>Father</option><option>Mother</option><option>Spouse</option>
          <option>Son</option><option>Daughter</option><option>Grandfather</option>
          <option>Grandmother</option><option>Sibling</option><option>Other</option>
        </select>
        <input id="fm_age" type="number" placeholder="Age"
          class="input-field px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
      </div>
      <input id="fm_bloodGroup" placeholder="Blood Group (optional)"
        class="input-field w-full mb-2 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
      <input id="fm_allergies" placeholder="Allergies (optional)"
        class="input-field w-full mb-2 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none"/>
      <button onclick="submitFamilyMember()" class="w-full bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold py-2 rounded-lg">
        Save Family Member
      </button>
    </div>
  `;
}

async function submitFamilyMember() {
  const member = {
    ownerEmail: currentUser.email,
    name: document.getElementById('fm_name').value.trim(),
    relation: document.getElementById('fm_relation').value,
    age: document.getElementById('fm_age').value,
    bloodGroup: document.getElementById('fm_bloodGroup').value.trim(),
    allergies: document.getElementById('fm_allergies').value.trim()
  };
  if (!member.name) { showToast('Name lakho!', 'yellow'); return; }
  try {
    await fetch('/api/family', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(member)
    });
    showToast('Family member added! ✓', 'green');
    document.getElementById('addFamilyFormWrap').innerHTML = '';
    loadFamilyList();
    loadFamilyDropdown();
  } catch (err) {
    showToast('Failed to add family member!', 'red');
  }
}

async function loadFamilyList() {
  const list = document.getElementById('familyList');
  try {
    const res = await fetch(`/api/family?email=${encodeURIComponent(currentUser.email)}`);
    const data = await res.json();
    if (!data.success || data.data.length === 0) {
      list.innerHTML = '<p class="text-slate-400 text-center py-4 text-sm">No family members added yet.</p>';
      return;
    }
    list.innerHTML = data.data.map(m => `
      <div class="border-b border-slate-100 py-3 flex justify-between items-start">
        <div>
          <p class="text-sm font-semibold text-slate-800">${m.name} <span class="text-xs text-slate-400 font-normal">(${m.relation}${m.age ? ', ' + m.age + ' yrs' : ''})</span></p>
          ${m.bloodGroup ? `<p class="text-xs text-slate-500">🩸 ${m.bloodGroup}</p>` : ''}
          ${m.allergies ? `<p class="text-xs text-amber-600">⚠️ ${m.allergies}</p>` : ''}
        </div>
        <button onclick="deleteFamilyMember('${m._id}')" class="text-xs text-red-500 hover:text-red-700 font-semibold">Remove</button>
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = '<p class="text-red-400 text-center py-4 text-sm">Failed to load family members.</p>';
  }
}

async function deleteFamilyMember(id) {
  try {
    await fetch(`/api/family/${id}`, { method: 'DELETE' });
    showToast('Removed.', 'red');
    loadFamilyList();
    loadFamilyDropdown();
  } catch (err) {
    showToast('Failed to remove!', 'red');
  }
}

// Populates the "Appointment For" dropdown on the booking form.
async function loadFamilyDropdown() {
  const select = document.getElementById('forName');
  if (!select || currentUser.role !== 'patient') return;
  try {
    const res = await fetch(`/api/family?email=${encodeURIComponent(currentUser.email)}`);
    const data = await res.json();
    select.innerHTML = '<option value="Self">Myself</option>' +
      (data.data || []).map(m => `<option value="${m.name}">${m.name} (${m.relation})</option>`).join('');
  } catch (err) {
    select.innerHTML = '<option value="Self">Myself</option>';
  }
}
