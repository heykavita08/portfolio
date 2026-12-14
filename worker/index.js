// The site itself is static files (dist/). This small Worker only touches /videos/* and /audio/*.
// iPhones ask for media a byte range at a time and refuse to play it without that, and the static file
// server always sends the whole file. The files are small, so each is cut here.
// It also sets how long browsers keep them: for good when the address carries a version (?v=5), else a day.

// One range only ("bytes=0-1", "bytes=500-", "bytes=-500"); anything else gets the whole file, as the spec allows.
async function media(request, env) {
  const url = new URL(request.url);
  const headers = new Headers(request.headers);
  headers.delete('range');
  const res = await env.ASSETS.fetch(new Request(request.url, { method: request.method, headers }));
  if (res.status !== 200 && res.status !== 304) return res;
  const out = new Headers(res.headers);
  out.set('accept-ranges', 'bytes');
  out.set('cache-control', url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=86400');
  if (res.status === 304) return new Response(null, { status: 304, headers: out });
  const [, from, to] = request.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
  // If-Range: the rest of a file that has since changed is no use, so send it whole.
  const same = !request.headers.has('if-range') || request.headers.get('if-range') === res.headers.get('etag');
  if (request.method !== 'GET' || !same || (!from && !to)) return new Response(res.body, { status: 200, headers: out });

  // "bytes=0-" is how browsers start a video: the whole file, so pass it straight through.
  const length = Number(res.headers.get('content-length'));
  if (from && Number(from) === 0 && !to && length) {
    out.set('content-range', `bytes 0-${length - 1}/${length}`);
    return new Response(res.body, { status: 206, headers: out });
  }

  const file = await res.arrayBuffer();
  const size = file.byteLength;
  const start = from ? Number(from) : Math.max(0, size - Number(to));
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  out.delete('content-length');
  if (start >= size || start > end) {
    out.set('content-range', `bytes */${size}`);
    out.set('cache-control', 'no-store');
    return new Response(null, { status: 416, headers: out });
  }
  out.set('content-range', `bytes ${start}-${end}/${size}`);
  return new Response(new Uint8Array(file, start, end - start + 1), { status: 206, headers: out });
}

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    return pathname.startsWith('/videos/') || pathname.startsWith('/audio/') ? media(request, env) : env.ASSETS.fetch(request);
  },
};
