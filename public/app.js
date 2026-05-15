const app = document.querySelector('#app');
const defaultGoals = ['Study for exams', 'Learn coding', 'Build a career skill', 'Explore science'];
let profile = getStoredProfile();
let state = {
  query: 'web development full course',
  videos: [],
  selectedVideo: null,
  status: 'idle',
  notice: '',
};

function getStoredProfile() {
  try {
    return JSON.parse(localStorage.getItem('vlogger_ai_profile'));
  } catch {
    return null;
  }
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function saveProfile(nextProfile) {
  profile = nextProfile;
  localStorage.setItem('vlogger_ai_profile', JSON.stringify(nextProfile));
  render();
  searchVideos();
}

function logout() {
  localStorage.removeItem('vlogger_ai_profile');
  profile = null;
  state = { ...state, videos: [], selectedVideo: null, status: 'idle', notice: '' };
  render();
}

async function searchVideos(nextQuery = state.query) {
  state = { ...state, status: 'loading', notice: '', query: nextQuery };
  render();

  try {
    const response = await fetch(`/api/videos/search?q=${encodeURIComponent(nextQuery)}&maxResults=12`);
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.details || payload.error || 'Search failed');
    }

    state = {
      ...state,
      videos: payload.videos || [],
      selectedVideo: payload.videos?.[0] || null,
      status: 'ready',
      notice:
        payload.source === 'demo'
          ? 'Demo mode: add YOUTUBE_API_KEY on the backend to search live YouTube videos.'
          : 'Showing live YouTube long-form video results.',
    };
  } catch (error) {
    state = { ...state, status: 'error', notice: error.message };
  }

  render();
}

function renderLogin() {
  app.innerHTML = `
    <main class="auth-page">
      <section class="auth-card">
        <div class="brand-mark">V</div>
        <p class="eyebrow">Welcome to VLOGGER_AI</p>
        <h1>Long-form videos only. Zero Shorts. One focused goal.</h1>
        <p class="auth-copy">Sign in locally to create a focused learning session and search real educational videos through the backend.</p>
        <form id="login-form" class="auth-form">
          <label>Your name<input id="name" placeholder="Example: Alex" /></label>
          <label>Today's goal
            <select id="goal">
              ${defaultGoals.map((goal) => `<option>${escapeHtml(goal)}</option>`).join('')}
            </select>
          </label>
          <button type="submit">Start focused session</button>
        </form>
      </section>
    </main>
  `;

  document.querySelector('#login-form').addEventListener('submit', (event) => {
    event.preventDefault();
    saveProfile({
      name: document.querySelector('#name').value.trim() || 'Focused learner',
      goal: document.querySelector('#goal').value,
    });
  });
}

function renderVideoCard(video) {
  const isSelected = video.id === state.selectedVideo?.id;
  return `
    <article class="video-card ${isSelected ? 'selected' : ''}" data-video-id="${escapeHtml(video.id)}">
      <div class="thumb-wrap">
        <img src="${escapeHtml(video.thumbnail)}" alt="" loading="lazy" />
        <span class="duration">${escapeHtml(video.durationLabel || video.duration)}</span>
      </div>
      <div class="video-card-body">
        <h3>${escapeHtml(video.title)}</h3>
        <p>${escapeHtml(video.channelTitle)}</p>
        <small>${escapeHtml(video.description || 'Long-form learning video')}</small>
      </div>
    </article>
  `;
}

function renderDashboard() {
  const totalMinutes = Math.round(state.videos.reduce((sum, video) => sum + (video.durationSeconds || 0), 0) / 60);
  const selected = state.selectedVideo;

  app.innerHTML = `
    <main class="app-shell">
      <header class="hero">
        <nav>
          <div class="logo"><span>V</span> VLOGGER_AI</div>
          <button id="logout" class="ghost">↩ Reset session</button>
        </nav>
        <div class="hero-grid">
          <section>
            <p class="eyebrow">✨ Shorts-free video discovery</p>
            <h1>Search videos that help you finish your goals without reels or shorts distractions.</h1>
            <p>Hi ${escapeHtml(profile.name)}. Your current mission is <strong>${escapeHtml(profile.goal)}</strong>. Search long-form videos, pick one, and stay inside a clean focused player.</p>
            <form id="search-form" class="search-bar">
              <span>🔎</span>
              <input id="query" value="${escapeHtml(state.query)}" placeholder="Search long videos to study..." />
              <button ${state.status === 'loading' ? 'disabled' : ''}>${state.status === 'loading' ? 'Searching...' : 'Search'}</button>
            </form>
            ${state.notice ? `<p class="notice ${state.status}">${escapeHtml(state.notice)}</p>` : ''}
          </section>
          <aside class="focus-panel">
            <div><span>🎯</span><span>Goal-first feed</span></div>
            <div><span>🛡️</span><span>No shorts route or vertical feed</span></div>
            <div><span>📚</span><span>${state.videos.length} curated long videos</span></div>
            <div><span>✅</span><span>${totalMinutes || 0}+ minutes of focused content</span></div>
          </aside>
        </div>
      </header>

      <section class="content-grid">
        <div class="player-panel">
          ${selected ? `
            <div class="player-frame">
              <iframe src="${escapeHtml(selected.embedUrl)}" title="${escapeHtml(selected.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
            </div>
            <div class="player-meta">
              <p class="eyebrow">▶ Now playing</p>
              <h2>${escapeHtml(selected.title)}</h2>
              <p>${escapeHtml(selected.channelTitle)}</p>
            </div>
          ` : '<div class="empty-state">Search for videos to start your focused session.</div>'}
        </div>

        <div class="results-panel">
          <div class="section-title"><h2>Focused results</h2><span>Long-form only</span></div>
          ${state.status === 'loading' ? '<div class="empty-state">Finding focused videos...</div>' : ''}
          ${state.status === 'error' ? `<div class="empty-state error">${escapeHtml(state.notice)}</div>` : ''}
          ${state.status !== 'loading' && state.videos.length === 0 ? '<div class="empty-state">No videos found. Try a different topic.</div>' : ''}
          <div class="video-list">${state.videos.map(renderVideoCard).join('')}</div>
        </div>
      </section>
    </main>
  `;

  document.querySelector('#logout').addEventListener('click', logout);
  document.querySelector('#search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    searchVideos(document.querySelector('#query').value);
  });
  document.querySelectorAll('.video-card').forEach((card) => {
    card.addEventListener('click', () => {
      state = { ...state, selectedVideo: state.videos.find((video) => video.id === card.dataset.videoId) };
      render();
    });
  });
}

function render() {
  if (!profile) {
    renderLogin();
    return;
  }

  renderDashboard();
}

render();
if (profile) {
  searchVideos();
}
