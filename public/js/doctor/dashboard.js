// doctor/dashboard.js
// Stats chart shown on the doctor's dashboard tab, plus the shared tab
// switcher used by the bottom nav for every role.

async function loadStats() {
  if (!navigator.onLine) {
    const cached = localStorage.getItem('cachedStats');
    if (cached) {
      const s = JSON.parse(cached);
      document.getElementById('totalPatients').textContent = s.total;
      document.getElementById('todayPatients').textContent = s.todayPatients;
      document.getElementById('pendingCount').textContent = s.pending;
      document.getElementById('doneCount').textContent = s.done;
      if (s.doctorStats) renderDoctorChart(s.doctorStats);
    }
    return;
  }
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();
    const s = data.data;
    localStorage.setItem('cachedStats', JSON.stringify(s));
    document.getElementById('totalPatients').textContent = s.total;
    document.getElementById('todayPatients').textContent = s.todayPatients;
    document.getElementById('pendingCount').textContent = s.pending;
    document.getElementById('doneCount').textContent = s.done;
    if (s.doctorStats) renderDoctorChart(s.doctorStats);
  } catch (err) {
    console.log('Stats error:', err);
  }
}

function renderDoctorChart(doctorStats) {
  const ctx = document.getElementById('doctorChart').getContext('2d');
  if (window.doctorChartInstance) window.doctorChartInstance.destroy();
  window.doctorChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: doctorStats.map(d => d._id),
      datasets: [{
        label: 'Patients',
        data: doctorStats.map(d => d.count),
        backgroundColor: ['#0ea5e9', '#6366f1', '#10b981', '#f59e0b'],
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
    }
  });
}

// Shared bottom-nav tab switcher (dashboard / register / patients / inquiries).
function showTab(tab) {
  document.getElementById('dashboardTab').classList.add('hidden');
  document.getElementById('registerTab').classList.add('hidden');
  document.getElementById('patientsTab').classList.add('hidden');
  document.getElementById('inquiriesTab').classList.add('hidden');
  document.getElementById(tab + 'Tab').classList.remove('hidden');
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  document.getElementById('btn-' + tab).classList.add('active');
  if (tab === 'inquiries') loadInquiriesForReception();
}
