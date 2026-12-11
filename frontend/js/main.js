// ===== 1. Mobile menu toggle =====
const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');

if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    menuBtn.classList.toggle('active');
    navLinks.classList.toggle('open');
  });

  // close the menu when a link is clicked
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      menuBtn.classList.remove('active');
      navLinks.classList.remove('open');
    });
  });
}

// ===== 2. Reveal elements on scroll =====
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('show');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// ===== 3. Live server check (uses the Phase 1 /api/health route) =====
const badge = document.getElementById('statusBadge');
const statusText = document.getElementById('serverStatus');

if (badge) {
  fetch('/api/health')
    .then(res => res.json())
    .then(data => {
      badge.classList.add('online');
      statusText.textContent = `Server online · ${data.app}`;
    })
    .catch(() => {
      badge.classList.add('offline');
      statusText.textContent = 'Server offline';
    });
}