// Production is a Workers Static Assets deployment. Pages uses functions/ directly.
import { onRequestGet, onRequestPost } from './functions/api/booking.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'shwenaethit.com' && ['GET','HEAD'].includes(request.method)) {
      url.hostname = 'www.shwenaethit.com';
      return Response.redirect(url.href, 308);
    }
    if (url.pathname === '/api/booking') {
      if (request.method === 'GET') return onRequestGet();
      if (request.method === 'POST') return onRequestPost({request});
      return new Response(null,{status:405,headers:{Allow:'GET, POST'}});
    }
    return env.ASSETS.fetch(request);
  }
};
