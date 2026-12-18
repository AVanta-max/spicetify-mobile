import { normalizeNowPlaying, safeArtwork, STATUS_TEXT } from '../src/integrations/mediasession/normalize';

const ok = { status: 'ok', title: ' Midnight City ', artist: 'M83', album: 'Hurry Up', durationMs: 243000, positionMs: 102000.4, isPlaying: true, artwork: 'https://i.scdn.co/image/abc' };

describe('normalizeNowPlaying', () => {
  test('maps a good payload to the PlayerPreview track shape', () => {
    const r = normalizeNowPlaying(ok);
    expect(r.status).toBe('ok');
    expect(r.track).toEqual({ title: 'Midnight City', artist: 'M83', album: 'Hurry Up', artwork: 'https://i.scdn.co/image/abc', isPlaying: true, progressMs: 102000, durationMs: 243000, device: 'Spotify app on this phone', isEpisode: false });
  });
  test.each([['no-access'], ['not-running'], ['idle']])('passes through status %s with no track', (s) => expect(normalizeNowPlaying({ status: s })).toEqual({ status: s, track: null }));
  test.each([[null], [undefined], ['x'], [42], [{}], [{ status: 'weird' }]])('garbage %p is an error, never a throw', (v) => expect(normalizeNowPlaying(v)).toEqual({ status: 'error', track: null }));
  test('ok without a title degrades to idle', () => expect(normalizeNowPlaying({ ...ok, title: '   ' })).toEqual({ status: 'idle', track: null }));
  test('progress is clamped to duration; bad numbers become 0', () => {
    expect(normalizeNowPlaying({ ...ok, positionMs: 999999999 }).track.progressMs).toBe(243000);
    const t = normalizeNowPlaying({ ...ok, durationMs: 'x', positionMs: -5 }).track;
    expect(t.durationMs).toBe(0); expect(t.progressMs).toBe(0);
  });
  test('isPlaying must be exactly true; long strings are capped', () => {
    expect(normalizeNowPlaying({ ...ok, isPlaying: 'true' }).track.isPlaying).toBe(false);
    expect(normalizeNowPlaying({ ...ok, title: 'a'.repeat(5000) }).track.title).toHaveLength(300);
  });
});
describe('safeArtwork', () => {
  test.each([['https://x.test/a.jpg'], ['content://media/1'], ['data:image/jpeg;base64,/9j/4AAQ=']])('allows %s', (u) => expect(safeArtwork(u)).toBe(u));
  test.each([['http://x.test/a.jpg'], ['file:///sdcard/a.jpg'], ['javascript:alert(1)'], ['data:text/html;base64,AAAA'], [''], [null], [7]])('blocks %p', (u) => expect(safeArtwork(u)).toBeNull());
  test('oversized data URIs are refused', () => expect(safeArtwork('data:image/jpeg;base64,' + 'A'.repeat(800 * 1024))).toBeNull());
});
test('every status has user-facing text', () => { for (const k of ['unavailable', 'no-access', 'not-running', 'idle', 'error']) expect(STATUS_TEXT[k].length).toBeGreaterThan(10); });
