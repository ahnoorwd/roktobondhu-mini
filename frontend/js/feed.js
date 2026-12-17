requireLogin();

const postsList = document.getElementById('postsList');
const postContent = document.getElementById('postContent');
const postBlood = document.getElementById('postBlood');
const postLocation = document.getElementById('postLocation');
const postUrgent = document.getElementById('postUrgent');
const postBtn = document.getElementById('postBtn');
const requestFields = document.getElementById('requestFields');
const filterBlood = document.getElementById('filterBlood');

let postType = 'request';
let filterType = '';

postBlood.innerHTML = optionsHtml(BLOOD_GROUPS, 'Blood group needed');
postLocation.innerHTML = optionsHtml(DIVISIONS, 'Location');
filterBlood.innerHTML = optionsHtml(BLOOD_GROUPS, 'All blood groups');
document.getElementById('composerAvatar').innerHTML = avatarInner(getUser() || {});

// ===== my card =====
async function loadMe() {
  try {
    const me = await api('/auth/me');
    saveAuth(getToken(), me);
        document.getElementById('composerAvatar').innerHTML = avatarInner(me);
    document.getElementById('meCard').innerHTML = `
            <div class="avatar lg">${avatarInner(me)}</div>
      <h3>${escapeHtml(me.name)}</h3>
      <p class="muted"><span class="blood-tag">${me.bloodGroup}</span> · ${escapeHtml(me.district)}</p>
      <span class="status ${me.available ? 'on' : 'off'}">${me.available ? 'Available to donate' : 'Not available'}</span>
      <div class="side-stats">
        <div><strong>${me.followers.length}</strong><span>Followers</span></div>
        <div><strong>${me.following.length}</strong><span>Following</span></div>
      </div>
      <a href="profile.html" class="btn btn-outline btn-block">View my profile</a>`;
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ===== feed =====
async function loadPosts() {
  postsList.innerHTML = '<div class="skeleton"></div>'.repeat(3);
  const params = new URLSearchParams();
  if (filterType) params.set('type', filterType);
  if (filterBlood.value) params.set('bloodGroup', filterBlood.value);

  try {
    const posts = await api('/posts?' + params.toString());
    postsList.innerHTML = posts.length ? posts.map(postHTML).join('') : emptyFeed;
  } catch (err) {
    postsList.innerHTML = `<div class="empty-state"><p>❌ ${escapeHtml(err.message)}</p></div>`;
  }
}

// ===== composer =====
document.querySelectorAll('.type-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.type-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    postType = btn.dataset.type;
    requestFields.hidden = postType !== 'request';
  });
});

postContent.addEventListener('input', () => {
  document.getElementById('charCount').textContent = `${postContent.value.length} / 1000`;
});

postBtn.addEventListener('click', async () => {
  const content = postContent.value.trim();
  if (!content) return showToast('Write something first', 'error');
  const isRequest = postType === 'request';
  if (isRequest && !postBlood.value) return showToast('Choose the blood group needed', 'error');

  postBtn.disabled = true;
  postBtn.textContent = 'Posting...';
  try {
    const post = await api('/posts', {
      method: 'POST',
      body: {
        type: postType,
        content,
        bloodGroup: isRequest ? postBlood.value : '',
        location: isRequest ? postLocation.value : '',
        urgent: isRequest && postUrgent.checked,
      },
    });
    if (postsList.querySelector('.empty-state')) postsList.innerHTML = '';
    postsList.insertAdjacentHTML('afterbegin', postHTML(post));

    postContent.value = '';
    postBlood.value = '';
    postLocation.value = '';
    postUrgent.checked = false;
    document.getElementById('charCount').textContent = '0 / 1000';
    showToast('Posted! 🩸');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    postBtn.disabled = false;
    postBtn.textContent = 'Post';
  }
});

// ===== filters =====
document.querySelectorAll('.chip-btn').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.chip-btn').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    filterType = chip.dataset.type;
    loadPosts();
  });
});
filterBlood.addEventListener('change', loadPosts);

// ===== start =====
setupPostEvents(postsList);
loadMe();
loadPosts();