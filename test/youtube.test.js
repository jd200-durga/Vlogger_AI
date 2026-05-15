import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, parseIsoDuration, searchLongFormVideos } from '../server/youtube.js';

test('parseIsoDuration converts YouTube durations to seconds', () => {
  assert.equal(parseIsoDuration('PT1H2M3S'), 3723);
  assert.equal(parseIsoDuration('PT45M'), 2700);
  assert.equal(parseIsoDuration('PT59S'), 59);
});

test('formatDuration creates readable labels', () => {
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3661), '1:01:01');
});

test('searchLongFormVideos returns demo data without an API key', async () => {
  const result = await searchLongFormVideos({ query: 'coding', maxResults: 2, apiKey: '' });

  assert.equal(result.source, 'demo');
  assert.equal(result.videos.length, 2);
  assert.ok(result.videos.every((video) => video.durationSeconds > 60));
});
