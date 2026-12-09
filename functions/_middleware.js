// Cloudflare Pages Middleware: Dynamically injects ?to=<GuestName> into og:title & <title>
// so Viber/Messenger link previews display ONLY the guest name + couple names + invitation image.
export async function onRequest(context) {
  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) return response;

  const url = new URL(context.request.url);
  const guest = (url.searchParams.get('to') || url.searchParams.get('guest') || '').trim();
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
