export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { message, policy, agentName } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  const policyDesc =
    policy === 'standard'
      ? 'Standard 30-Day Return & Full Refund Policy'
      : 'Defective / Damaged Items Only (14-Day Window)';

  const prompt = `You are a senior human customer experience specialist named ${agentName} working for an e-commerce brand.
Write a warm, empathetic, concise, and natural email reply to the customer message below. Do NOT sound like an AI or robot.
Applicable Store Policy: ${policyDesc}

Customer Message:
"${message}"

Return ONLY a valid JSON object in this exact format (no markdown, no backticks):
{
  "category": "Refund / Defect" or "Exchange Request" or "General Inquiry",
  "decision": "Short 5-7 word summary of policy decision",
  "reply": "Full email reply text"
}`;

  try {
    const host = ['generativelanguage', 'googleapis', 'com'].join('.');
    const url = 'https://' + host + '/v1beta/models/gemini-2.5-flash:generateContent?key=' + apiKey;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    return res.status(200).json(parsed);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to generate response' });
  }
}
