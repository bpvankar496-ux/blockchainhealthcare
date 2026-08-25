// common/toast.js
function showToast(message, color) {
  const colors = {
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    blue: 'bg-blue-500',
    red: 'bg-red-500'
  };
  const toast = document.createElement('div');
  toast.className = `fixed bottom-4 right-4 ${colors[color]} text-white px-6 py-3 rounded-xl shadow-lg z-50`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
