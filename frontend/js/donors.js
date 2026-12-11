requireLogin();

const fBlood = document.getElementById('fBlood');
const fDistrict = document.getElementById('fDistrict');
const fAvailable = document.getElementById('fAvailable');
const grid = document.getElementById('donorGrid');
const resultCount = document.getElementById('resultCount');
const me = getUser();

fBlood.innerHTML = optionsHtml(BLOOD_GROUPS, 'All blood groups');
fDistrict.innerHTML = optionsHtml(DIVISIONS, 'All divisions');

// allow links like donors.html?bloodGroup=B%2B
fBlood.value = new URLSearchParams(window.location.search).get('bloodGroup') || '';

function donorHTML(u, i) {
  const isMe = u._id === me._id;
  return `
  <div class="donor-card" style="animation-delay:${i * 0.05}s">
    ${isMe ? '<span class="you-tag">You</span>' : ''}
    <span class="donor-blood">${u.bloodGroup}</span>
    <div class="avatar lg">${initials(u.name)}</div>
    <h3>${escapeHtml(u.name)}</h3>
    <p class="muted">📍 ${escapeHtml(u.district)}</p>
    <span class="status ${u.available ? 'on' : 'off'}">${u.available ? 'Available' : 'Not available'}</span>
    ${u.bio ? `<p class="donor-bio">${escapeHtml(u.bio)}</p>` : ''}
    <p class="donor-last">Last donated: ${u.lastDonation ? formatDate(u.lastDonation) : 'Not shared'}</p>
    <div class="donor-actions">
      <a href="profile.html?id=${u._id}" class="btn btn-outline">Profile</a>
      ${u.phone && !isMe ? `<a href="tel:${escapeHtml(u.phone)}" class="btn btn-primary">📞 Call</a>` : ''}
    </div>
  </div>`;
}

async function loadDonors() {
  grid.innerHTML = '<div class="skeleton" style="height:280px"></div>'.repeat(3);
  resultCount.textContent = '';

  const params = new URLSearchParams();
  if (fBlood.value) params.set('bloodGroup', fBlood.value);
  if (fDistrict.value) params.set('district', fDistrict.value);
  if (fAvailable.checked) params.set('available', 'true');

  try {
    const users = await api('/users?' + params.toString());
    resultCount.textContent = `${users.length} donor${users.length === 1 ? '' : 's'} found`;
    grid.innerHTML = users.length
      ? users.map(donorHTML).join('')
      : `<div class="empty-state" style="grid-column:1/-1">
           <span class="big">🔍</span>
           <p>No donors match these filters. Try another division.</p>
         </div>`;
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>❌ ${escapeHtml(err.message)}</p></div>`;
  }
}

[fBlood, fDistrict, fAvailable].forEach((el) => el.addEventListener('change', loadDonors));
loadDonors();