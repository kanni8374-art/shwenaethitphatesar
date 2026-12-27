// Guest names appear in social previews only when the host requests it.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'shwenaethit.com' && ['GET', 'HEAD'].includes(context.request.method)) {
    url.hostname = 'www.shwenaethit.com';
    return Response.redirect(url.href, 308);
  }
  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) return response;


  if (url.searchParams.get('previewName') !== '1') return response;
  const guest = (url.searchParams.get('to') || url.searchParams.get('guest') || '').trim().slice(0, 100);
  if (!guest) return response;

  const safeGuest = guest.replace(/[<>"]/g, '');
  const prefix = safeGuest.endsWith('ထံသို့') ? safeGuest : `${safeGuest}ထံသို့`;

  return new HTMLRewriter()
    .on('meta[property="og:title"]', {
      element(el) {
        const orig = el.getAttribute('content') || '';
        el.setAttribute('content', `${prefix} · ${orig}`);
      }
    })
    .on('title', {
      text(text) {
        if (text.text.trim()) text.before(`${prefix} · `);
      }
    })
    .transform(response);
}
