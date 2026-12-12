// The site itself is static files (dist/). This small Worker only touches /audio/*.
// iPhones ask for sound a byte range at a time and may refuse to play without it, and the static file
// server always sends the whole file. The audio files are small, so each is cut here.

// One range only ("bytes=0-1", "bytes=500-", "bytes=-500"); anything else gets the whole file, as the spec allows.
async function audio(request, env) {
  const headers = new Headers(request.headers);
  headers.delete('range');
  const res = await env.ASSETS.fetch(new Request(request.url, { method: request.method, headers }));
  if (res.status !== 200) return res;
  const out = new Headers(res.headers);
  out.set('accept-ranges', 'bytes');
  const [, from, to] = request.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
  // If-Range: the rest of a file that has since changed is no use, so send it whole.
  const same = !request.headers.has('if-range') || request.headers.get('if-range') === res.headers.get('etag');
  if (request.method !== 'GET' || !same || (!from && !to)) return new Response(res.body, { status: 200, headers: out });

  const file = await res.arrayBuffer();
  const size = file.byteLength;
  const start = from ? Number(from) : Math.max(0, size - Number(to));
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  out.delete('content-length');
  if (start >= size || start > end) {
    out.set('content-range', `bytes */${size}`);
    return new Response(null, { status: 416, headers: out });
  }
  out.set('content-range', `bytes ${start}-${end}/${size}`);
  return new Response(file.slice(start, end + 1), { status: 206, headers: out });
}

export default {
  fetch(request, env) {
    return new URL(request.url).pathname.startsWith('/audio/') ? audio(request, env) : env.ASSETS.fetch(request);
  },
};
