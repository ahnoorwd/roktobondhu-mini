requireLogin();

const me = getUser();
const profileId = new URLSearchParams(window.location.search).get('id') || me._id;
const isMe = profileId === me._id;

const profileCard = document.getElementById('profileCard');
const postsList = document.getElementById('postsList');
const modal = document.getElementById('editModal');
let profileUser = null;

if (isMe) document.getElementById('navProfile').classList.add('active');

// ===== 1. profile card =====
async function loadProfile() {
  try {
    const user = await api(`/users/${profileId}`);
    profileUser = user;
    document.title = `${user.name} – RoktoBondhu`;

    const following = user.followers.includes(me._id);
    const firstName = escapeHtml(user.name.split(' ')[0]);

    let actions;
    if (isMe) {
      actions = '<button class="btn btn-primary" id="editBtn">✏️ Edit profile</button>';
    } else {
      actions = `<button class="btn ${following ? 'btn-outline' : 'btn-primary'}" id="followBtn">
                   ${following ? '✓ Following' : '+ Follow'}
                 </button>`;
      if (user.phone) {
        actions += `<a href="tel:${escapeHtml(user.phone)}" class="btn btn-ghost">📞 Call</a>`;
      }
    }

    let bio = '';
    if (user.bio) bio = `<p class="profile-bio">${escapeHtml(user.bio)}</p>`;
    else if (isMe) bio = '<p class="profile-bio muted">Add a short bio so people know you better.</p>';

    profileCard.innerHTML = `
      <div class="profile-cover"></div>
      <div class="profile-body">
                <div class="avatar-wrap">
          <div class="avatar xl" id="profileAvatar">${avatarInner(user)}</div>
          ${isMe ? `
            <label class="avatar-add" title="Change photo">
              +
              <input type="file" id="avatarInput" accept="image/png, image/jpeg, image/webp" hidden>
            </label>` : ''}
        </div>
        <div class="profile-top">
          <div>
            <h1>${escapeHtml(user.name)}</h1>
            <p class="muted">
              <span class="blood-tag lg">${user.bloodGroup}</span>
              📍 ${escapeHtml(user.district)} · Joined ${formatDate(user.createdAt)}
            </p>
            <span class="status ${user.available ? 'on' : 'off'}">
              ${user.available ? 'Available to donate' : 'Not available right now'}
            </span>
          </div>
          <div class="profile-actions">${actions}</div>
        </div>

        ${bio}

        <div class="profile-details">
          ${user.phone ? `<span>📞 ${escapeHtml(user.phone)}</span>` : ''}
          <span>🩸 Last donated: ${user.lastDonation ? formatDate(user.lastDonation) : 'Not shared'}</span>
        </div>

        <div class="profile-stats">
          <div><strong>${user.postsCount}</strong><span>Posts</span></div>
          <div><strong id="followersCount">${user.followersCount}</strong><span>Followers</span></div>
          <div><strong>${user.followingCount}</strong><span>Following</span></div>
        </div>
      </div>`;

    document.getElementById('postsHeading').textContent = isMe ? 'My posts' : `${user.name.split(' ')[0]}'s posts`;
    profileCard.dataset.firstName = firstName;
  } catch (err) {
    profileCard.innerHTML = `
      <div class="empty-state">
        <span class="big">😕</span>
        <p>${escapeHtml(err.message)}</p><br>
        <a href="feed.html" class="btn btn-primary">Back to feed</a>
      </div>`;
    document.getElementById('postsHeading').hidden = true;
  }
}

// ===== 2. this user's posts =====
async function loadUserPosts() {
  postsList.innerHTML = '<div class="skeleton"></div>'.repeat(2);
  try {
    const posts = await api(`/posts?author=${profileId}`);
    postsList.innerHTML = posts.length ? posts.map(postHTML).join('') : emptyFeed;
  } catch (err) {
    postsList.innerHTML = '';
  }
}

// ===== 3. follow / edit buttons =====
profileCard.addEventListener('click', async (e) => {
  if (e.target.closest('#editBtn')) return openModal();

  const followBtn = e.target.closest('#followBtn');
  if (!followBtn) return;

  followBtn.disabled = true;
  try {
    const res = await api(`/users/${profileId}/follow`, { method: 'PUT' });
    followBtn.className = `btn ${res.following ? 'btn-outline' : 'btn-primary'}`;
    followBtn.textContent = res.following ? '✓ Following' : '+ Follow';
    document.getElementById('followersCount').textContent = res.followersCount;
    showToast(res.following ? `You're now following ${profileCard.dataset.firstName} 🤝` : 'Unfollowed');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    followBtn.disabled = false;
  }
});

// ===== 4. edit profile popup =====
document.getElementById('eBlood').innerHTML = optionsHtml(BLOOD_GROUPS, 'Select');
document.getElementById('eDistrict').innerHTML = optionsHtml(DIVISIONS, 'Select');

function openModal() {
  const u = profileUser;
  document.getElementById('eName').value = u.name;
  document.getElementById('eBlood').value = u.bloodGroup;
  document.getElementById('eDistrict').value = u.district;
  document.getElementById('ePhone').value = u.phone || '';
  document.getElementById('eLast').value = u.lastDonation ? u.lastDonation.slice(0, 10) : '';
  document.getElementById('eBio').value = u.bio || '';
  document.getElementById('eAvailable').checked = u.available;
  modal.hidden = false;
}
const closeModal = () => (modal.hidden = true);

document.getElementById('closeModal').addEventListener('click', closeModal);
document.getElementById('cancelEdit').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

document.getElementById('editForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    name: val('eName'),
    bloodGroup: val('eBlood'),
    district: val('eDistrict'),
    phone: val('ePhone'),
    lastDonation: val('eLast') || null,
    bio: val('eBio'),
    available: document.getElementById('eAvailable').checked,
  };
  if (!body.name || !body.bloodGroup || !body.district) {
    return showToast('Name, blood group and district are required', 'error');
  }

  const saveBtn = document.getElementById('saveBtn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';
  try {
    const updated = await api('/users/me', { method: 'PUT', body });
    saveAuth(getToken(), updated);
    closeModal();
    showToast('Profile updated ✨');
    loadProfile();
    loadUserPosts(); // refresh the name/blood group shown on my posts
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save changes';
  }
});

// ===== 5. change profile photo =====
profileCard.addEventListener('change', async (e) => {
  if (e.target.id !== 'avatarInput') return;
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) return showToast('Please choose an image file', 'error');
  if (file.size > 5 * 1024 * 1024) return showToast('Image must be smaller than 5 MB', 'error');

  const avatarEl = document.getElementById('profileAvatar');
  try {
    const dataUrl = await resizeImage(file);
    avatarEl.innerHTML = `<img src="${dataUrl}" alt="">`; // instant preview
    avatarEl.classList.add('uploading');

    const updated = await api('/users/me/avatar', { method: 'PUT', body: { avatar: dataUrl } });
    saveAuth(getToken(), updated);
    profileUser = { ...profileUser, avatar: updated.avatar };
    showToast('Photo updated 📸');
    loadUserPosts(); // show the new photo on my posts
  } catch (err) {
    avatarEl.innerHTML = avatarInner(profileUser); // undo the preview
    showToast(err.message, 'error');
  } finally {
    avatarEl.classList.remove('uploading');
    e.target.value = '';
  }
});


// ===== start =====
setupPostEvents(postsList);
loadProfile();
loadUserPosts();