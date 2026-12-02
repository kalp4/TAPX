export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const upstreamUrls = [
    'https://open.er-api.com/v6/latest/USD',
    'https://api.frankfurter.dev/v1/latest?base=USD'
  ];

  for (const url of upstreamUrls) {
    try {
      const upstream = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!upstream.ok) continue;
      const json = await upstream.json();
      const rawRates = json?.rates;
      if (rawRates && typeof rawRates === 'object') {
        return res.status(200).json({
          base: 'USD',
          rates: { USD: 1, ...rawRates },
          updatedAt: new Date().toISOString()
        });
      }
    } catch {
      // Try secondary provider
    }
  }

  return res.status(503).json({ error: 'Unable to fetch exchange rates right now' });
}
