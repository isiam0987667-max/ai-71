import express from 'express';
import fetch from 'node-fetch';

const app = express();
const PORT = process.env.PORT || 3000;

/* ========= CHANGE ONLY THESE ========= */
const GITHUB_USER = 'isiam0987667-max';
const REPO = 'se';
const BRANCH = 'main';
const FILE_PATH = 'index.html';
/* ==================================== */

const TOKEN = process.env.TOKEN;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

if (!TOKEN || !ADMIN_TOKEN) {
  console.error("TOKEN বা ADMIN_TOKEN missing");
  process.exit(1);
}

app.use(express.urlencoded({ extended: true }));

/* ---------- FORM ---------- */
app.get('/', (req, res) => {
  res.send(`
    <h2>Video Link Adder (Render)</h2>
    <form method="POST" action="/add">
      <input name="admin" placeholder="Admin Token" required><br><br>
      <input name="url" placeholder="Video URL" required style="width:350px"><br><br>
      <button type="submit">Add Link</button>
    </form>
  `);
});

/* ---------- ADD LINK ---------- */
app.post('/add', async (req, res) => {
  const { admin, url } = req.body;

  if (admin !== ADMIN_TOKEN) {
    return res.send("❌ Wrong Admin Token");
  }

  const parts = url.split('/');
  const title = (parts.pop() || parts.pop()).split(/[?#]/)[0];

  const apiUrl = `https://api.github.com/repos/${GITHUB_USER}/${REPO}/contents/${FILE_PATH}`;

  try {
    const r1 = await fetch(apiUrl, {
      headers: { Authorization: `token ${TOKEN}` }
    });
    const data = await r1.json();

    const html = Buffer.from(data.content, 'base64').toString();

    const newItem = `
<li>
  <a class="video-link" href="${url}" target="_blank">${title}</a>
  <span class="url-text">${url}</span>
</li>`;

    const updated = html.replace(
      /(<ul id="videoList">)/,
      `$1\n${newItem}`
    );

    const r2 = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        Authorization: `token ${TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: `Add video: ${title}`,
        content: Buffer.from(updated).toString('base64'),
        sha: data.sha
      })
    });

    if (r2.ok) {
      res.send("✅ Link Added Successfully <br><a href='/'>Back</a>");
    } else {
      res.send("❌ GitHub update failed");
    }

  } catch (e) {
    res.send("Error: " + e.message);
  }
});

app.listen(PORT, () => console.log("Running on port " + PORT));
