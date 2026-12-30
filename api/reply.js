export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { message, policy, customRules, agentName } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'API key missing in Vercel' });
  }

  const policyDesc =
    policy === 'standard'
      ? 'Standard 30-Day Return & Full Refund Policy'
      : 'Defective / Damaged Items Only (14-Day Window)';

  const extraRules = customRules
    ? `\nAdditional Store Rules & Brand Guidelines:\n${customRules}`
    : '';

  const prompt = `You are a senior human customer experience specialist named ${agentName} working for an e-commerce brand.
Write a warm, empathetic, concise, and natural reply to the customer message or review below. Do NOT sound like an AI or robot.
Reply in the same language as the customer's message.
Base Store Policy: ${policyDesc}${extraRules}

Customer Message / Review:
"${message}"

Return ONLY a valid JSON object in this exact format:
{
  "category": "Refund / Defect" or "Exchange Request" or "Product Review" or "General Inquiry",
  "decision": "Short 5-7 word summary of policy decision",
  "reply": "Full reply text"
}`;

  try {
    const host = ['generativelanguage', 'googleapis', 'com'].join('.');
    const url = 'https://' + host + '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + apiKey;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(500).json({ error: data.error?.message || 'Gemini API Error' });
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return res.status(200).json(parsed);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
