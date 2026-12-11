// build the 8 blood group buttons
const GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
document.getElementById('bloodPicker').innerHTML = GROUPS.map((g, i) => `
  <input type="radio" name="bloodGroup" id="bg${i}" value="${g}">
  <label for="bg${i}">${g}</label>
`).join('');

const form = document.getElementById('registerForm');
const btn = document.getElementById('submitBtn');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const bloodGroup = document.querySelector('input[name="bloodGroup"]:checked')?.value;
  const body = {
    name: val('name'),
    email: val('email'),
    password: document.getElementById('password').value,
    bloodGroup,
    district: val('district'),
    phone: val('phone'),
  };

  // check the form before sending
  if (!body.name || !body.email || !body.password || !body.district) {
    return showToast('Please fill in all required fields', 'error');
  }
  if (!bloodGroup) return showToast('Please choose your blood group', 'error');
  if (body.password.length < 6) return showToast('Password must be at least 6 characters', 'error');

  btn.disabled = true;
  btn.textContent = 'Creating account...';

  try {
    const data = await api('/auth/register', { method: 'POST', body });
    saveAuth(data.token, data.user);
    showToast(`Welcome, ${data.user.name}! 🎉`);
    setTimeout(() => (window.location.href = 'feed.html'), 1200);
  } catch (err) {
    showToast(err.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Create account';
  }
});