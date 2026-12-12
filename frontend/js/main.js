// ===== 1. Mobile menu toggle =====
const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');

if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    menuBtn.classList.toggle('active');
    navLinks.classList.toggle('open');
  });
  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menuBtn.classList.remove('active');
      navLinks.classList.remove('open');
    });
  });
}

// ===== 2. Reveal elements on scroll =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('show');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// ===== 3. Landing page: guest vs logged-in buttons =====
const isLoggedIn = !!localStorage.getItem('token');

document.querySelectorAll('.js-app-link').forEach((link) => {
  if (!isLoggedIn) return;
  link.href = link.dataset.user || 'feed.html';
  if (link.dataset.userText) link.textContent = link.dataset.userText;
});

if (isLoggedIn) {
  document.getElementById('loginLink')?.remove();
  document.getElementById('ctaLogin')?.remove();
  const joinLink = document.getElementById('joinLink');
  if (joinLink) {
    joinLink.textContent = 'Go to feed →';
    joinLink.href = 'feed.html';
  }
}

// ===== 4. Landing page: live stats with count-up =====
function countUp(el, target) {
  let current = 0;
  const step = Math.max(1, Math.ceil(target / 40));
  const timer = setInterval(() => {
    current = Math.min(target, current + step);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 30);
}

const statEls = document.querySelectorAll('[data-stat]');
if (statEls.length) {
  fetch('/api/stats')
    .then((res) => res.json())
    .then((stats) => statEls.forEach((el) => countUp(el, stats[el.dataset.stat] || 0)))
    .catch(() => statEls.forEach((el) => (el.textContent = '–')));
}

// ===== 5. Landing page: latest 3 blood requests =====
const latestRequests = document.getElementById('latestRequests');

function requestCard(p, i) {
  const author = p.author || { name: 'User' };
  const helpLink = isLoggedIn ? 'feed.html' : 'register.html';
  return `
  <div class="req-card" style="animation-delay:${i * 0.1}s">
    <div class="req-top">
      <span class="req-blood">${p.bloodGroup || '🩸'}</span>
      ${p.urgent ? '<span class="req-urgent">🆘 Urgent</span>' : ''}
    </div>
    <p class="req-text">${escapeHtml(p.content)}</p>
    <div class="req-meta">
      <span>📍 ${escapeHtml(p.location || author.district || 'Bangladesh')}</span>
      <span>${timeAgo(p.createdAt)}</span>
    </div>
    <div class="req-foot">
      <span>by ${escapeHtml(author.name)}</span>
      <a href="${helpLink}" class="btn btn-outline btn-sm">I can help</a>
    </div>
  </div>`;
}

if (latestRequests) {
  fetch('/api/posts?type=request')
    .then((res) => res.json())
    .then((posts) => {
      const latest = posts.slice(0, 3);
      latestRequests.innerHTML = latest.length
        ? latest.map(requestCard).join('')
        : `<div class="empty-state" style="grid-column:1/-1">
             <span class="big">🎉</span>
             <p>No open blood requests right now.</p>
           </div>`;
    })
    .catch(() => {
      latestRequests.innerHTML = '<p class="lock-note" style="grid-column:1/-1">Could not load requests right now.</p>';
    });
}