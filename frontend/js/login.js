const form = document.getElementById('loginForm');
const btn = document.getElementById('submitBtn');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const body = {
    email: val('email'),
    password: document.getElementById('password').value,
  };

  if (!body.email || !body.password) {
    return showToast('Please enter your email and password', 'error');
  }

  btn.disabled = true;
  btn.textContent = 'Logging in...';

  try {
    const data = await api('/auth/login', { method: 'POST', body });
    saveAuth(data.token, data.user);
    showToast(`Welcome back, ${data.user.name}! 👋`);
    setTimeout(() => (window.location.href = 'feed.html'), 1000);
  } catch (err) {
    showToast(err.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Log in';
  }
});