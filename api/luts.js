const { list, put, del } = require('@vercel/blob');

function validLut(item) {
  return item && item.name && item.lut && item.lut.size && Array.isArray(item.lut.table);
}

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const { blobs } = await list({ prefix: 'luts/' });
      const items = await Promise.all(blobs.map(async blob => {
        const response = await fetch(blob.url);
        if (!response.ok) return null;
        const item = await response.json();
        return validLut(item) ? { ...item, url: blob.url } : null;
      }));
      return res.status(200).json(items.filter(Boolean));
    }

    if (req.method === 'POST') {
      if (!validLut(req.body)) return res.status(400).json({ error: 'Invalid LUT' });
      const item = { ...req.body, id: req.body.id || Date.now() };
      const safeName = item.name.replace(/[^a-z0-9._-]/gi, '_');
      const blob = await put(`luts/${Date.now()}-${safeName}.json`, JSON.stringify(item), {
        access: 'public',
        addRandomSuffix: true,
        contentType: 'application/json'
      });
      return res.status(201).json({ ...item, url: blob.url });
    }

    if (req.method === 'DELETE') {
      if (!req.body || !req.body.url) return res.status(400).json({ error: 'Missing LUT URL' });
      await del(req.body.url);
      return res.status(204).end();
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    return res.status(500).json({ error: 'LUT storage is not configured' });
  }
};
