// ===== shared post code (used by feed.html and profile.html) =====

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
            <a href="profile.html?id=${author._id}" class="avatar">${avatarInner(author)}</a>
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
    <a href="profile.html?id=${author._id}" class="avatar sm">${avatarInner(author)}</a>    <div class="comment-body">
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
    <p>No posts here yet.</p>
  </div>`;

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

// like / comments / delete for every post inside "container"
function setupPostEvents(container) {
  container.addEventListener('click', async (e) => {
    const postEl = e.target.closest('.post');
    if (!postEl) return;
    const id = postEl.dataset.id;

    const likeBtn = e.target.closest('.like-btn');
    if (likeBtn) {
      try {
        const res = await api(`/posts/${id}/like`, { method: 'PUT' });
        likeBtn.classList.toggle('liked', res.liked);
        likeBtn.querySelector('.heart').textContent = res.liked ? '❤️' : '🤍';
        likeBtn.querySelector('.like-count').textContent = res.likesCount;
        if (res.liked) {
          likeBtn.classList.remove('pop');
          void likeBtn.offsetWidth;
          likeBtn.classList.add('pop');
        }
      } catch (err) { showToast(err.message, 'error'); }
      return;
    }

    if (e.target.closest('.comment-toggle')) {
      const box = postEl.querySelector('.comments');
      box.hidden = !box.hidden;
      if (!box.hidden && !postEl.dataset.loaded) loadComments(postEl);
      return;
    }

    if (e.target.closest('.delete-btn')) {
      if (!confirm('Delete this post?')) return;
      try {
        await api(`/posts/${id}`, { method: 'DELETE' });
        postEl.classList.add('removing');
        setTimeout(() => {
          postEl.remove();
          if (!container.querySelector('.post')) container.innerHTML = emptyFeed;
        }, 350);
        showToast('Post deleted');
      } catch (err) { showToast(err.message, 'error'); }
      return;
    }

    const delBtn = e.target.closest('.comment-del');
    if (delBtn) {
      const commentEl = delBtn.closest('.comment');
      try {
        await api(`/posts/${id}/comments/${commentEl.dataset.cid}`, { method: 'DELETE' });
        commentEl.remove();
        const count = postEl.querySelector('.comment-count');
        count.textContent = Number(count.textContent) - 1;
      } catch (err) { showToast(err.message, 'error'); }
    }
  });

  container.addEventListener('submit', async (e) => {
    if (!e.target.matches('.comment-form')) return;
    e.preventDefault();
    const form = e.target;
    const postEl = form.closest('.post');
    const input = form.querySelector('input');
    const text = input.value.trim();
    if (!text) return;

    try {
      const comment = await api(`/posts/${postEl.dataset.id}/comments`, { method: 'POST', body: { text } });
      const list = postEl.querySelector('.comment-list');
      list.querySelector('.empty-small')?.remove();
      list.insertAdjacentHTML('beforeend', commentHTML(comment));
      const count = postEl.querySelector('.comment-count');
      count.textContent = Number(count.textContent) + 1;
      input.value = '';
    } catch (err) { showToast(err.message, 'error'); }
  });
}