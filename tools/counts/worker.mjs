const pages = new Set(['/', '/agents/', '/o3chords/', '/o3chords/build.html',
  '/o3chords/learn.html', '/zero-synth/', '/zero-synth/play.html', '/zero-synth/build.html',
  '/rpi-audio/', '/rpi-audio/build/', '/rpi-audio/manual/', '/privacy.html']);
const demos = new Map([['/', 'together'], ['/o3chords/', 'o3chords'],
  ['/zero-synth/', 'zero-os'], ['/zero-synth/play.html', 'zero-os'], ['/rpi-audio/', 'rpi-audio']]);
const sources = new Set(['direct', 'internal', 'other', 'synthtopia.com', 'github.com',
  'google.com', 'bing.com', 'youtube.com', 'reddit.com', 'facebook.com', 'instagram.com',
  'matrixsynth.com', 'sonicstate.com', 'gearnews.com', 'modwiggler.com', 'lines.community', 't.co']);
const origin = 'https://o3chords.com';
const reject = () => new Response(null, {status: 400});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/count' || url.search ||
        request.headers.get('Origin') !== origin || !request.headers.has('Content-Length') ||
        Number(request.headers.get('Content-Length')) > 256) return reject();
    const body = await request.json().catch(() => null);
    if (!body || !pages.has(body.page)) return reject();
    const {page, event, source, entry} = body;
    // Independent totals only. No request row, visitor key or cross-dimension join.
    const rows = [];
    if (event === 'demo' && demos.has(page) && Object.keys(body).length === 2) {
      rows.push(['demo', demos.get(page)]);
    } else if (event === 'view' && sources.has(source) && typeof entry === 'boolean' &&
               Object.keys(body).length === 4) {
      rows.push(['view', page]);
      if (entry) {
        const country = request.cf?.country;
        rows.push(['entry', page], ['source', source],
          ['country', /^[A-Z]{2}$/.test(country) ? country : 'XX']);
      }
    } else return reject();
    const statement = env.DB.prepare(
      'INSERT INTO counts VALUES(CURRENT_DATE, ?, ?, 1) ON CONFLICT DO UPDATE SET total=total+1');
    await env.DB.batch(rows.map(row => statement.bind(...row)));
    return new Response(null, {status: 204, headers: {'Access-Control-Allow-Origin': origin}});
  }
};
