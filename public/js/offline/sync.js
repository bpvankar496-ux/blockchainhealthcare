// offline/sync.js
// Service worker registration, online/offline status indicator, and
// automatic syncing of queued offline patients once connectivity returns.

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
    .then(() => console.log('Service Worker Registered'))
    .catch(err => console.log('SW Error:', err));
}

function updateStatus2() {
  const indicator = document.getElementById('statusIndicator');
  const statusText = document.getElementById('statusText');
  if (navigator.onLine) {
    indicator.className = 'w-3 h-3 rounded-full bg-green-400';
    statusText.textContent = 'Online';
    statusText.className = 'text-green-300 font-semibold text-sm';
  } else {
    indicator.className = 'w-3 h-3 rounded-full bg-yellow-400';
    statusText.textContent = 'Offline';
    statusText.className = 'text-yellow-300 font-semibold text-sm';
  }
}

window.addEventListener('online', async () => {
  updateStatus2();
  showToast('Back online! Syncing...', 'blue');
  const offlinePatients = await getOfflinePatients();
  if (offlinePatients.length > 0) {
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patients: offlinePatients })
      });
      const data = await res.json();
      if (data.success) {
        await clearOfflinePatients();
        showToast(`${data.synced} patients synced!`, 'green');
        loadPatients();
        loadStats();
      }
    } catch (err) {
      console.log('Sync failed:', err);
    }
  }
});

window.addEventListener('offline', () => {
  updateStatus2();
  showToast('Gone offline! Saving locally.', 'yellow');
});
