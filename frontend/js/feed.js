requireLogin();

// ===== elements =====
const postsList = document.getElementById('postsList');
const postContent = document.getElementById('postContent');
const postBlood = document.getElementById('postBlood');
const postLocation = document.getElementById('postLocation');
const postUrgent = document.getElementById('postUrgent');
const postBtn = document.getElementById('postBtn');
const requestFields = document.getElementById('requestFields');
const filterBlood = document.getElementById('filterBlood');

let postType = 'request'; // composer type
let filterType = '';      // feed filter

// fill the dropdowns
postBlood.innerHTML = optionsHtml(BLOOD_GROUPS, 'Blood group needed');
postLocation.innerHTML = optionsHtml(DIVISIONS, 'Location');
filterBlood.innerHTML = optionsHtml(BLOOD_GROUPS, 'All blood groups');
document.getElementById('composerAvatar').textContent = initials(getUser()?.name);

// ===== 1. my profile card =====
async function loadMe() {
  try {
    const me = await api('/auth/me');
    saveAuth(getToken(), me); // keep the saved user up to date
    document.getElementById('composerAvatar').textContent = initials(me.name);
    document.getElementById('meCard').innerHTML = `
      <div class="avatar lg">${initials(me.name)}</div>
      <h3>${escapeHtml(me.name)}</h3>
      <p class="muted"><span class="blood-tag">${me.bloodGroup}</span> · ${escapeHtml(me.district)}</p>
      <span class="status ${me.available ? 'on' : 'off'}">
        ${me.available ? 'Available to donate' : 'Not available'}
      </span>
      <div class="side-stats">
        <div><strong>${me.followers.length}</strong><span>Followers</span></div>
        <div><strong>${me.following.length}</strong><span>Following</span></div>
      </div>
      <a href="profile.html" class="btn btn-outline btn-block">View my profile</a>`;
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ===== 2. build the HTML for one post =====
function postHTML(p) {
  const me = getUser();
  const author = p.author || { name: 'Deleted user' };
  const liked = p.likes.includes(me._id);
  const isMine = author._id === me._id;

  const badge = p.type === 'story' ? '💬 Story' : p.urgent ? '🆘 Urgent' : '🩸 Request';

  const info = p.type === 'request' && (p.bloodGroup || p.location)
    ? `<div class="post-info">
        ${p.bloodGroup ? `<span>🩸 Needs <b>${p.bloodGroup}</b></span>` : ''}
        ${p.location ? `<span>📍 ${escapeHtml(p.location)}</span>` : ''}
      </div>`
    : '';

  return `
  <article class="post ${p.type === 'request' && p.urgent ? 'urgent' : ''}" data-id="${p._id}">
    <div class="post-head">
      <a href="profile.html?id=${author._id}" class="avatar">${initials(author.name)}</a>
      <div class="post-meta">
        <a href="profile.html?id=${author._id}" class="post-author">${escapeHtml(author.name)}</a>
        <span class="post-sub">
          ${author.bloodGroup ? `<span class="blood-tag">${author.bloodGroup}</span>` : ''}
          ${escapeHtml(author.district || '')} · ${timeAgo(p.createdAt)}
        </span>
      </div>
      <span class="type-badge ${p.type}">${badge}</span>
    </div>

    <p class="post-content">${escapeHtml(p.content)}</p>
    ${info}

    <div class="post-actions">
      <button class="action like-btn ${liked ? 'liked' : ''}">
        <span class="heart">${liked ? '❤️' : '🤍'}</span>
        <span class="like-count">${p.likes.length}</span>
      </button>
      <button class="action comment-toggle">💬 <span class="comment-count">${p.commentCount || 0}</span></button>
      ${isMine ? '<button class="action delete-btn">🗑️ Delete</button>' : ''}
    </div>

    <div class="comments" hidden>
      <div class="comment-list"></div>
      <form class="comment-form">
        <input class="input" placeholder="Write a comment..." maxlength="500">
        <button class="btn btn-primary" type="submit">Send</button>
      </form>
    </div>
  </article>`;
}

function commentHTML(c) {
  const me = getUser();
  const author = c.author || { name: 'Deleted user' };
  return `
  <div class="comment" data-cid="${c._id}">
    <a href="profile.html?id=${author._id}" class="avatar sm">${initials(author.name)}</a>
    <div class="comment-body">
      <a href="profile.html?id=${author._id}" class="comment-author">${escapeHtml(author.name)}</a>
      ${author.bloodGroup ? `<span class="blood-tag">${author.bloodGroup}</span>` : ''}
      <p>${escapeHtml(c.text)}</p>
      <span class="comment-time">${timeAgo(c.createdAt)}</span>
    </div>
    ${author._id === me._id ? '<button class="comment-del" title="Delete comment">✕</button>' : ''}
  </div>`;
}

const emptyFeed = `
  <div class="empty-state">
    <span class="big">🩸</span>
    <p>No posts here yet. Be the first to post!</p>
  </div>`;

// ===== 3. load the feed =====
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

// ===== 4. composer =====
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

    // reset the composer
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

// ===== 5. filters =====
document.querySelectorAll('.chip-btn').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.chip-btn').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    filterType = chip.dataset.type;
    loadPosts();
  });
});
filterBlood.addEventListener('change', loadPosts);

// ===== 6. like / comments / delete (one listener for all posts) =====
async function loadComments(postEl) {
  const list = postEl.querySelector('.comment-list');
  list.innerHTML = '<p class="empty-small">Loading...</p>';
  try {
    const comments = await api(`/posts/${postEl.dataset.id}/comments`);
    list.innerHTML = comments.length
      ? comments.map(commentHTML).join('')
      : '<p class="empty-small">No comments yet. Say something kind 💬</p>';
    postEl.dataset.loaded = 'true';
  } catch (err) {
    list.innerHTML = `<p class="empty-small">❌ ${escapeHtml(err.message)}</p>`;
  }
}

postsList.addEventListener('click', async (e) => {
  const postEl = e.target.closest('.post');
  if (!postEl) return;
  const id = postEl.dataset.id;

  // ❤️ like
  const likeBtn = e.target.closest('.like-btn');
  if (likeBtn) {
    try {
      const res = await api(`/posts/${id}/like`, { method: 'PUT' });
      likeBtn.classList.toggle('liked', res.liked);
      likeBtn.querySelector('.heart').textContent = res.liked ? '❤️' : '🤍';
      likeBtn.querySelector('.like-count').textContent = res.likesCount;
      if (res.liked) {
        likeBtn.classList.remove('pop');
        void likeBtn.offsetWidth; // restart the animation
        likeBtn.classList.add('pop');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
    return;
  }

  // 💬 open / close comments
  if (e.target.closest('.comment-toggle')) {
    const box = postEl.querySelector('.comments');
    box.hidden = !box.hidden;
    if (!box.hidden && !postEl.dataset.loaded) loadComments(postEl);
    return;
  }

  // 🗑️ delete post
  if (e.target.closest('.delete-btn')) {
    if (!confirm('Delete this post?')) return;
    try {
      await api(`/posts/${id}`, { method: 'DELETE' });
      postEl.classList.add('removing');
      setTimeout(() => {
        postEl.remove();
        if (!postsList.querySelector('.post')) postsList.innerHTML = emptyFeed;
      }, 350);
      showToast('Post deleted');
    } catch (err) {
      showToast(err.message, 'error');
    }
    return;
  }

  // ✕ delete comment
  const delBtn = e.target.closest('.comment-del');
  if (delBtn) {
    const commentEl = delBtn.closest('.comment');
    try {
      await api(`/posts/${id}/comments/${commentEl.dataset.cid}`, { method: 'DELETE' });
      commentEl.remove();
      const count = postEl.querySelector('.comment-count');
      count.textContent = Number(count.textContent) - 1;
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
});

// add a comment
postsList.addEventListener('submit', async (e) => {
  if (!e.target.matches('.comment-form')) return;
  e.preventDefault();

  const form = e.target;
  const postEl = form.closest('.post');
  const input = form.querySelector('input');
  const text = input.value.trim();
  if (!text) return;

  try {
    const comment = await api(`/posts/${postEl.dataset.id}/comments`, {
      method: 'POST',
      body: { text },
    });
    const list = postEl.querySelector('.comment-list');
    list.querySelector('.empty-small')?.remove();
    list.insertAdjacentHTML('beforeend', commentHTML(comment));
    const count = postEl.querySelector('.comment-count');
    count.textContent = Number(count.textContent) + 1;
    input.value = '';
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// ===== start =====
loadMe();
loadPosts();