export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({
      status: 'active',
      message: 'ClearDesk Universal Review Webhook is ready.'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};

    // 여러 평점 사이트(Judge.me, Trustpilot, Loox, Google 등)의 다양한 데이터 형식을 하나로 통역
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

    const rating =
      body.rating ||
      body.review?.rating ||
      body.stars ||
      5;

    const reviewText =
      body.review?.body ||
      body.text ||
      body.comment ||
      body.body ||
      '';

    if (!reviewText) {
      return res.status(400).json({ error: 'No review text found in payload' });
    }

    return res.status(200).json({
      received: true,
      ticket: {
        id: 'rev_' + Date.now(),
        source,
        reviewer,
        rating,
        text: reviewText,
        createdAt: new Date().toISOString()
      }
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
