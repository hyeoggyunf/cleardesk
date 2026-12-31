export default async function handler(req, res) {
  const sbUrl = process.env.SUPABASE_URL;
  const sbKey = process.env.SUPABASE_KEY;

  if (!sbUrl || !sbKey) {
    return res.status(500).json({ error: 'Supabase keys missing in Vercel' });
  }

  const headers = {
    'Content-Type': 'application/json',
    apikey: sbKey,
    Authorization: 'Bearer ' + sbKey,
    Prefer: 'return=representation'
  };

  // 1. 대기 중인 리뷰 목록 불러오기 (GET)
  if (req.method === 'GET') {
    try {
      const r = await fetch(`${sbUrl}/rest/v1/reviews?status=eq.pending&order=id.desc`, { headers });
      const data = await r.json();
      return res.status(200).json({ reviews: Array.isArray(data) ? data : [] });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  // 2. 리뷰 처리 완료 상태 업데이트 (PATCH)
  if (req.method === 'PATCH') {
    try {
      const { id, ai_reply } = req.body || {};
      await fetch(`${sbUrl}/rest/v1/reviews?id=eq.${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: 'resolved', ai_reply })
      });
      return res.status(200).json({ resolved: true });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  // 3. 외부 평점 사이트에서 새 리뷰 수신 후 DB에 영구 저장 (POST)
  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      const source =
        body.source ||
        (body.review?.curated ? 'Judge.me' :
         body.events ? 'Trustpilot' :
         body.starRating ? 'Google Reviews' : 'Shopify / External');

      const reviewer =
        body.reviewer?.name ||
        body.review?.reviewer?.name ||
        body.consumer?.displayName ||
        body.author ||
        'Verified Customer';

      const rating = Number(body.rating || body.review?.rating || body.stars || 5);
      const review_text = body.review?.body || body.text || body.comment || body.body || '';

      if (!review_text) {
        return res.status(400).json({ error: 'No review text found' });
      }

      const r = await fetch(`${sbUrl}/rest/v1/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ source, reviewer, rating, review_text, status: 'pending' })
      });

      const saved = await r.json();
      if (!r.ok) return res.status(500).json({ error: saved.message || 'DB Insert Error' });

      return res.status(200).json({ received: true, ticket: saved[0] });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
