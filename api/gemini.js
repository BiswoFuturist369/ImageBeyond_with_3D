const MODEL_CHAIN = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.8-flash']

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { message: 'Method not allowed' } })
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey) {
    return res.status(500).json({
      error: { message: 'GEMINI_API_KEY is not configured in Vercel environment variables.' },
    })
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {}
  let lastStatus = 502
  let lastMessage = 'AI service is temporarily busy. Please try again.'

  for (const model of MODEL_CHAIN) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!upstream.ok) {
        const errData = await upstream.json().catch(() => ({}))
        lastStatus = upstream.status
        lastMessage = errData?.error?.message || `HTTP ${upstream.status}`
        if (
          upstream.status === 429 ||
          upstream.status === 503 ||
          upstream.status === 500 ||
          upstream.status === 404
        ) {
          continue
        }
        return res.status(upstream.status).json({ error: { message: lastMessage } })
      }

      const data = await upstream.json()
      return res.status(200).json(data)
    } catch (err) {
      lastMessage = err instanceof Error ? err.message : 'Upstream request failed'
    }
  }

  return res.status(lastStatus).json({ error: { message: lastMessage } })
}
