// common/theme.js
function toggleDarkMode() {
  document.documentElement.classList.toggle('dark');
  const btn = document.getElementById('darkModeBtn');
  btn.textContent = document.documentElement.classList.contains('dark') ? '' : '';
}
