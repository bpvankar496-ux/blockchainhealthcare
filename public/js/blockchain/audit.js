// blockchain/audit.js
// Shared helpers for writing tamper-proof audit entries to the blockchain.
// Every module that needs to log an event or save a record calls these
// instead of duplicating the fetch() calls everywhere.

/**
 * Logs a lightweight event (login, registration, etc.) to the blockchain.
 * Fire-and-forget: failures are logged to console but never block the UI.
 */
function logBlockchainEvent(userId, userName, eventType, details) {
  return fetch('/api/blockchain/log-event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, userName, eventType, details })
  }).catch(err => console.log('Blockchain event log failed:', err));
}

/**
 * Saves a full clinical record (diagnosis + prescription) to the blockchain.
 * Returns the parsed response so callers can react to success/failure
 * (e.g. showing a toast), unlike logBlockchainEvent which is silent.
 */
async function saveBlockchainRecord(patientId, doctorName, diagnosis, prescription) {
  const res = await fetch('/api/blockchain/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patientId, doctorName, diagnosis, prescription })
  });
  const data = await res.json();
  return { ok: res.ok, data };
}
