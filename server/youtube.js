const YOUTUBE_API_BASE_URL = 'https://www.googleapis.com/youtube/v3';
const MIN_LONG_FORM_SECONDS = 61;

const DEMO_VIDEOS = [
  {
    id: 'demo-focus-1',
    title: 'Deep Work Study Session - Distraction Free Learning',
    description: 'A demo long-form learning video shown when a YouTube API key has not been configured.',
    channelTitle: 'VLOGGER_AI Demo',
    thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
    publishedAt: '2026-01-01T00:00:00Z',
    duration: 'PT42M',
    durationSeconds: 2520,
    watchUrl: 'https://www.youtube.com/',
    embedUrl: 'https://www.youtube.com/embed/videoseries?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs',
  },
  {
    id: 'demo-focus-2',
    title: 'Complete Web Development Roadmap for Beginners',
    description: 'A demo result that represents the long-form tutorials VLOGGER_AI is designed to surface.',
    channelTitle: 'VLOGGER_AI Demo',
    thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
    publishedAt: '2026-01-02T00:00:00Z',
    duration: 'PT1H12M',
    durationSeconds: 4320,
    watchUrl: 'https://www.youtube.com/',
    embedUrl: 'https://www.youtube.com/embed/videoseries?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs',
  },
  {
    id: 'demo-focus-3',
    title: 'Build Better Habits With Goal-Based Learning',
    description: 'A demo motivational video card to help validate the product flow without external services.',
    channelTitle: 'VLOGGER_AI Demo',
    thumbnail: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=800&q=80',
    publishedAt: '2026-01-03T00:00:00Z',
    duration: 'PT28M',
    durationSeconds: 1680,
    watchUrl: 'https://www.youtube.com/',
    embedUrl: 'https://www.youtube.com/embed/videoseries?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs',
  },
];

function parseIsoDuration(duration = 'PT0S') {
  const match = duration.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);

  if (!match) {
    return 0;
  }

  const [, days = 0, hours = 0, minutes = 0, seconds = 0] = match.map((value) => Number(value || 0));

  return days * 86400 + hours * 3600 + minutes * 60 + seconds;
}

function formatDuration(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function normalizeVideo(item) {
  const duration = item.contentDetails?.duration || 'PT0S';
  const durationSeconds = parseIsoDuration(duration);
  const thumbnail =
    item.snippet?.thumbnails?.maxres?.url ||
    item.snippet?.thumbnails?.high?.url ||
    item.snippet?.thumbnails?.medium?.url ||
    item.snippet?.thumbnails?.default?.url ||
    '';

  return {
    id: item.id,
    title: item.snippet?.title || 'Untitled video',
    description: item.snippet?.description || '',
    channelTitle: item.snippet?.channelTitle || 'Unknown channel',
    thumbnail,
    publishedAt: item.snippet?.publishedAt || '',
    duration,
    durationSeconds,
    durationLabel: formatDuration(durationSeconds),
    watchUrl: `https://www.youtube.com/watch?v=${item.id}`,
    embedUrl: `https://www.youtube.com/embed/${item.id}`,
  };
}

async function fetchYoutubeJson(path, params, apiKey) {
  const url = new URL(`${YOUTUBE_API_BASE_URL}/${path}`);
  url.search = new URLSearchParams({ ...params, key: apiKey }).toString();

  const response = await fetch(url);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = payload.error?.message || 'YouTube API request failed';
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload;
}

async function searchLongFormVideos({ query, apiKey, maxResults = 12 }) {
  const safeQuery = query?.trim() || 'study productivity full course';

  if (!apiKey) {
    const matchingVideos = DEMO_VIDEOS.filter((video) =>
      `${video.title} ${video.description}`.toLowerCase().includes(safeQuery.toLowerCase()),
    );
    const orderedVideos = [...matchingVideos, ...DEMO_VIDEOS.filter((video) => !matchingVideos.includes(video))];

    return {
      source: 'demo',
      videos: orderedVideos.slice(0, Math.min(maxResults, DEMO_VIDEOS.length)),
    };
  }

  const searchPayload = await fetchYoutubeJson(
    'search',
    {
      part: 'snippet',
      q: safeQuery,
      type: 'video',
      videoDuration: 'long',
      safeSearch: 'strict',
      order: 'relevance',
      maxResults: String(Math.min(maxResults, 25)),
    },
    apiKey,
  );

  const ids = searchPayload.items.map((item) => item.id.videoId).filter(Boolean);

  if (ids.length === 0) {
    return { source: 'youtube', videos: [] };
  }

  const detailsPayload = await fetchYoutubeJson(
    'videos',
    {
      part: 'snippet,contentDetails,statistics',
      id: ids.join(','),
      maxResults: String(ids.length),
    },
    apiKey,
  );

  const videos = detailsPayload.items
    .map(normalizeVideo)
    .filter((video) => video.durationSeconds >= MIN_LONG_FORM_SECONDS);

  return { source: 'youtube', videos };
}

export { DEMO_VIDEOS, formatDuration, parseIsoDuration, searchLongFormVideos };
