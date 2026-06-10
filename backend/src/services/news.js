const COINDESK_URL = 'https://data-api.coindesk.com/news/v1/article/list?lang=EN&limit=30&order_by=PUBLISHED_ON&order_direction=DESC';

let cachedNews = [];
let lastFetch = 0;
const CACHE_TTL = 3 * 60 * 1000;

async function fetchFromCoinDesk(categories) {
  const key = process.env.COINDESK_API_KEY;
  if (!key) throw new Error('No COINDESK_API_KEY');

  const url = categories ? `${COINDESK_URL}&categories=${categories}` : COINDESK_URL;
  const res = await fetch(url, { headers: { 'x-api-key': key } });
  const json = await res.json();

  // Response: { Data: [...] } or { Data: { Entries: [...] } }
  const entries = Array.isArray(json?.Data) ? json.Data : json?.Data?.Entries;
  if (!Array.isArray(entries)) throw new Error(`Unexpected: ${JSON.stringify(json).slice(0, 120)}`);

  return entries.map(item => ({
    id: String(item.ID || item.id),
    title: item.TITLE || item.title,
    body: ((item.BODY || item.body || '')).slice(0, 300) + '...',
    url: item.URL || item.url,
    imageUrl: item.IMAGE_URL || item.imageurl || '',
    source: item.SOURCE_INFO?.NAME || item.source || '',
    publishedAt: new Date((item.PUBLISHED_ON || item.published_on) * 1000).toISOString(),
    tags: item.CATEGORY_DATA?.map(c => c.NAME).join(',') || item.categories || '',
  }));
}

// RSS fallback — CoinTelegraph + CoinDesk public RSS, no auth needed
const RSS_FEEDS = [
  'https://cointelegraph.com/rss',
  'https://www.coindesk.com/arc/outboundfeeds/rss/',
];

async function fetchFromRss() {
  const items = [];
  for (const feedUrl of RSS_FEEDS) {
    try {
      const res = await fetch(feedUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const xml = await res.text();
      const entries = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
      for (const [, block] of entries.slice(0, 15)) {
        const get = tag => {
          const m = block.match(new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?(.*?)(?:\\]\\]>)?<\\/${tag}>`, 's'));
          return m ? m[1].trim() : '';
        };
        const pubDate = get('pubDate');
        items.push({
          id: get('guid') || get('link'),
          title: get('title'),
          body: get('description').replace(/<[^>]+>/g, '').slice(0, 300) + '...',
          url: get('link'),
          imageUrl: (block.match(/url="([^"]+\.(jpg|png|webp))"/)?.[1]) || '',
          source: feedUrl.includes('cointelegraph') ? 'CoinTelegraph' : 'CoinDesk',
          publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
          tags: '',
        });
      }
    } catch (e) {
      console.warn('[News] RSS feed failed:', feedUrl, e.message);
    }
  }
  if (!items.length) throw new Error('All RSS feeds failed');
  return items.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}

export async function getNews(categories = '') {
  const now = Date.now();
  if (now - lastFetch < CACHE_TTL && cachedNews.length > 0) return cachedNews;

  try {
    cachedNews = await fetchFromCoinDesk(categories);
    lastFetch = now;
    console.log(`[News] Fetched ${cachedNews.length} articles from CoinDesk`);
  } catch (e) {
    console.warn('[News] CoinDesk failed, trying fallback:', e.message);
    try {
      cachedNews = await fetchFromRss();
      lastFetch = now;
      console.log(`[News] Fetched ${cachedNews.length} articles from RSS`);
    } catch (e2) {
      console.error('[News] All sources failed:', e2.message);
    }
  }
  return cachedNews;
}
