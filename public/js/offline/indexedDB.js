// offline/indexedDB.js
// Local IndexedDB store used to queue patient registrations made while offline.

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('healthcareDB', 1);
    request.onupgradeneeded = e => {
      e.target.result.createObjectStore('offlinePatients', {
        keyPath: 'id', autoIncrement: true
      });
    };
    request.onsuccess = e => resolve(e.target.result);
    request.onerror = e => reject(e);
  });
}

async function saveOffline(patient) {
  const db = await openDB();
  const tx = db.transaction('offlinePatients', 'readwrite');
  tx.objectStore('offlinePatients').add(patient);
}

async function getOfflinePatients() {
  const db = await openDB();
  const tx = db.transaction('offlinePatients', 'readonly');
  return new Promise((resolve, reject) => {
    const request = tx.objectStore('offlinePatients').getAll();
    request.onsuccess = e => resolve(e.target.result);
    request.onerror = e => reject(e);
  });
}

async function clearOfflinePatients() {
  const db = await openDB();
  const tx = db.transaction('offlinePatients', 'readwrite');
  tx.objectStore('offlinePatients').clear();
}
