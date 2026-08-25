// auth/googleAuth.js
window.onload = function () {
  if (window.google) {
    google.accounts.id.initialize({
      client_id: '413728857087-rb1kv75bb7tr04ii76veh0dv5kfe6te8.apps.googleusercontent.com',
      callback: handleGoogleSignIn
    });
    google.accounts.id.renderButton(
      document.getElementById('googleSignInBtn'),
      { theme: 'outline', size: 'large', width: 280 }
    );
  }
};

async function handleGoogleSignIn(response) {
  try {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: response.credential, role: currentRole })
    });
    const data = await res.json();
    if (data.success) {
      currentUser = data.data;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      localStorage.setItem('offlineUser', JSON.stringify(currentUser));
      showToast(`Welcome, ${currentUser.name}!`, 'green');
      showApp();
    } else {
      showToast(data.error || 'Google login failed!', 'red');
    }
  } catch (err) {
    showToast('Google login failed! Check internet.', 'red');
  }
}
