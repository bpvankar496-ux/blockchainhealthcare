// common/search.js
async function searchPatients() {
  const q = document.getElementById('searchInput').value.trim();
  if (!q) { loadPatients(); return; }
  if (!navigator.onLine) {
    showToast('Search needs internet!', 'yellow');
    return;
  }
  try {
    const res = await fetch(`/api/search?q=${q}`);
    const data = await res.json();
    renderPatients(data.data, false);
  } catch (err) {
    console.log('Search error:', err);
  }
}
