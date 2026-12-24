import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchContributions } from '../src/lib/data/githubActivity.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const days = await fetchContributions();
    // Visitors within the same minute share one answer, so GitHub is never flooded.
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
    return res.status(200).json({ days });
  } catch (error) {
    console.error('GitHub activity failed:', error instanceof Error ? error.message : error);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'GitHub is not answering right now.' });
  }
}
