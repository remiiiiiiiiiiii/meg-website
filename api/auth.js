// GitHub OAuth proxy for Sveltia CMS.
// Handles the two-step OAuth dance so the CMS can authenticate
// without needing PKCE (which GitHub doesn't support).
//
// Step 1: GET /api/auth            → redirect to GitHub authorize page
// Step 2: GET /api/auth?code=XXX   → exchange code for token, post to CMS popup

export default async function handler(req, res) {
  const { code } = req.query;
  const clientId     = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const redirectUri  = 'https://meg-website-three.vercel.app/api/auth';

  if (!code) {
    const params = new URLSearchParams({
      client_id:    clientId,
      redirect_uri: redirectUri,
      scope:        'repo',
    });
    res.redirect(302, `https://github.com/login/oauth/authorize?${params}`);
    return;
  }

  try {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri }),
    });
    const data = await tokenRes.json();

    res.setHeader('Content-Type', 'text/html');

    if (data.error || !data.access_token) {
      const msg = JSON.stringify(data.error_description || data.error || 'Auth failed');
      res.send(`<script>(window.opener||window.parent).postMessage('authorization:github:error:'+${msg},'*');window.close();</script>`);
      return;
    }

    const payload = JSON.stringify({ token: data.access_token, provider: 'github' });
    const message = JSON.stringify('authorization:github:success:' + payload);
    res.send(`<script>(window.opener||window.parent).postMessage(${message},'*');window.close();</script>`);
  } catch (err) {
    res.setHeader('Content-Type', 'text/html');
    const msg = JSON.stringify(err.message || 'Auth failed');
    res.send(`<script>(window.opener||window.parent).postMessage('authorization:github:error:'+${msg},'*');window.close();</script>`);
  }
}
