// Admin panel for a static site.
// NOTE: this login runs in the browser, so it only keeps casual visitors out.
// Real protection for the site comes from the GitHub token needed to publish.

// SHA-256 of "username:password". To change the login, replace this value with
// the SHA-256 of "NewUser:NewPassword".
const CREDENTIAL_HASH = 'e00b1dac8ebf93fbb0ab2a0ac04b9a49919394ae47322a562130dd1a20196d32';
const BRANCH = 'main';
const CONTENT_PATH = 'content.json';

const $ = id => document.getElementById(id);
const store = {
  get(k, s = localStorage) { try { return s.getItem(k); } catch { return null; } },
  set(k, v, s = localStorage) { try { s.setItem(k, v); } catch {} },
  del(k, s = localStorage) { try { s.removeItem(k); } catch {} },
};

let content = null;

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Login ----------
$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const hash = await sha256($('user').value.trim() + ':' + $('pass').value);
  if (hash === CREDENTIAL_HASH) {
    store.set('adminAuth', '1', sessionStorage);
    $('pass').value = '';
    showDashboard();
  } else {
    $('loginMsg').textContent = 'Wrong username or password.';
  }
});

$('logoutBtn').addEventListener('click', () => {
  store.del('adminAuth', sessionStorage);
  location.reload();
});

// ---------- Dashboard ----------
async function showDashboard() {
  $('loginView').hidden = true;
  $('dashView').hidden = false;
  $('repo').value = store.get('adminRepo') || guessRepo();
  $('token').value = store.get('adminToken') || '';

  const draft = store.get('adminDraft');
  if (draft) {
    content = JSON.parse(draft);
    msg('Loaded your unpublished draft.');
  } else {
    try {
      content = await (await fetch('../' + CONTENT_PATH, { cache: 'no-store' })).json();
    } catch {
      content = { siteName: '', tagline: '', about: '', contactEmail: '', sections: [] };
    }
  }
  render();
}

function guessRepo() {
  // On GitHub Pages: <owner>.github.io/<repo>/
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  const repo = location.pathname.split('/').filter(Boolean)[0];
  return m && repo && repo !== 'admin' ? `${m[1]}/${repo}` : 'sureshkumargranixian/my-website';
}

function render() {
  for (const k of ['siteName', 'tagline', 'about', 'contactEmail']) $(k).value = content[k] || '';
  const list = $('sectionList');
  list.innerHTML = '';
  content.sections.forEach((s, i) => {
    const item = document.createElement('div');
    item.className = 'section-item';
    item.innerHTML = `
      <label>Title</label><input data-i="${i}" data-f="title">
      <label>Text</label><textarea data-i="${i}" data-f="body"></textarea>
      <div class="row">
        <button class="secondary" data-move="${i}" data-dir="-1">↑</button>
        <button class="secondary" data-move="${i}" data-dir="1">↓</button>
        <button class="danger" data-del="${i}">Delete</button>
      </div>`;
    item.querySelector('[data-f="title"]').value = s.title;
    item.querySelector('[data-f="body"]').value = s.body;
    list.append(item);
  });
}

function collect() {
  for (const k of ['siteName', 'tagline', 'about', 'contactEmail']) content[k] = $(k).value.trim();
  document.querySelectorAll('#sectionList [data-f]').forEach(el => {
    content.sections[+el.dataset.i][el.dataset.f] = el.value;
  });
  return content;
}

$('sectionList').addEventListener('click', e => {
  const t = e.target;
  collect();
  if (t.dataset.del !== undefined) {
    if (!confirm('Delete this section?')) return;
    content.sections.splice(+t.dataset.del, 1);
  } else if (t.dataset.move !== undefined) {
    const i = +t.dataset.move, j = i + +t.dataset.dir;
    if (j < 0 || j >= content.sections.length) return;
    [content.sections[i], content.sections[j]] = [content.sections[j], content.sections[i]];
  } else return;
  render();
});

$('addSection').addEventListener('click', () => {
  collect();
  content.sections.push({ title: 'New section', body: '' });
  render();
});

$('saveDraftBtn').addEventListener('click', () => {
  store.set('adminDraft', JSON.stringify(collect()));
  msg('Draft saved in this browser (not live yet).');
});

$('downloadBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(collect(), null, 2) + '\n'], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'content.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

// ---------- Publish via GitHub API ----------
$('publishBtn').addEventListener('click', async () => {
  const repo = $('repo').value.trim();
  const token = $('token').value.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return msg('Enter the repository as owner/name.', true);
  if (!token) return msg('Enter a GitHub token to publish.', true);
  store.set('adminRepo', repo);
  store.set('adminToken', token);

  const api = `https://api.github.com/repos/${repo}/contents/${CONTENT_PATH}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
  msg('Publishing…');
  try {
    let sha;
    const cur = await fetch(`${api}?ref=${BRANCH}`, { headers, cache: 'no-store' });
    if (cur.ok) sha = (await cur.json()).sha;
    else if (cur.status !== 404) throw new Error(`GitHub said ${cur.status}`);

    const json = JSON.stringify(collect(), null, 2) + '\n';
    const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(json)));
    const res = await fetch(api, {
      method: 'PUT', headers,
      body: JSON.stringify({ message: 'Update site content from admin panel', content: b64, branch: BRANCH, sha }),
    });
    if (!res.ok) throw new Error(`GitHub said ${res.status}: ${(await res.json()).message || ''}`);
    store.del('adminDraft');
    msg('Published! The live site updates within a minute or two.');
  } catch (err) {
    msg('Publish failed. ' + err.message, true);
  }
});

function msg(text, isError = false) {
  $('publishMsg').textContent = text;
  $('publishMsg').className = 'msg' + (isError ? ' error' : '');
}

// Stay logged in for this browser tab.
if (store.get('adminAuth', sessionStorage) === '1') showDashboard();
