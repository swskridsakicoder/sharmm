const base = process.env.BASE_URL ?? 'http://localhost:8787';
const failures = [];
let cookie = '';

async function call(path, init = {}) {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(init.headers ?? {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  return { status: response.status, payload };
}

function check(name, condition, detail = '') {
  if (condition) console.log(`PASS ${name}`);
  else {
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
    failures.push(name);
  }
}

const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/4XcAAAAASUVORK5CYII=';

for (let i = 0; i < 50; i += 1) {
  try {
    const response = await fetch(`${base}/healthz`);
    if (response.ok) break;
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

try {
  const health = await call('/healthz');
  check('healthz', health.status === 200 && health.payload.ok === true, JSON.stringify(health));

  const templates = await call('/api/templates');
  check('templates list', templates.status === 200 && templates.payload.templates?.length >= 10, `got ${templates.payload.templates?.length}`);

  const email = `smoke-${Date.now()}@example.com`;
  const register = await call('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'smoke-pass-123', displayName: 'Smoke User' }),
  });
  check('register', register.status === 201 && Boolean(register.payload.user?.id), JSON.stringify(register.payload));

  const created = await call('/api/portfolios', {
    method: 'POST',
    body: JSON.stringify({ title: 'Smoke Portfolio', mode: 'template', templateId: 'atlas-studio' }),
  });
  const portfolio = created.payload.portfolio;
  check('create portfolio', created.status === 201 && portfolio?.pages?.length >= 4, JSON.stringify(created.payload).slice(0, 200));

  const project = await call('/api/projects', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Smoke Project',
      kind: 'web',
      category: 'Сайты',
      description: 'Тестовый проект',
      tools: ['React'],
      links: [],
      meta: {},
      pinned: true,
      hidden: false,
      portfolioId: portfolio.id,
    }),
  });
  check('create project', project.status === 201 && Boolean(project.payload.project?.id), JSON.stringify(project.payload));

  const upload = await call('/api/media/upload', {
    method: 'POST',
    body: JSON.stringify({ filename: 'pixel.png', mime: 'image/png', data: png }),
  });
  check('upload image', upload.status === 201 && upload.payload.url?.startsWith('/api/media/'), JSON.stringify(upload.payload));

  const mediaResponse = await fetch(`${base}${upload.payload.url}`);
  check('serve media', mediaResponse.status === 200 && mediaResponse.headers.get('content-type') === 'image/png');

  const page = portfolio.pages.find((item) => item.isHome) ?? portfolio.pages[0];
  const updated = await call(`/api/portfolios/pages/${page.id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      document: { sections: [...page.document.sections, { id: `smoke_${Date.now()}`, type: 'richText', props: { title: 'Smoke section', body: 'ok' }, style: {}, responsive: {} }] },
      seo: { title: portfolio.title, description: 'Smoke SEO description' },
    }),
  });
  check('update page document', updated.status === 200 && updated.payload.page?.document?.sections?.length === page.document.sections.length + 1, JSON.stringify(updated.payload).slice(0, 200));

  const published = await call(`/api/portfolios/${portfolio.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'published' }),
  });
  check('publish', published.status === 200 && published.payload.portfolio?.status === 'published', JSON.stringify(published.payload).slice(0, 200));

  const publicPage = await call(`/api/public/${portfolio.slug}`);
  check('public page', publicPage.status === 200 && publicPage.payload.pages?.length >= 4 && publicPage.payload.projects?.length >= 1, JSON.stringify(publicPage.payload).slice(0, 200));

  const seoResponse = await fetch(`${base}/p/${portfolio.slug}`);
  const html = await seoResponse.text();
  check(
    'seo meta injected',
    html.includes(`<title>${portfolio.title}</title>`) &&
      html.includes('content="Smoke SEO description"') &&
      html.includes(`href="http://localhost:5173/p/${portfolio.slug}"`),
    html.slice(0, 400),
  );
} catch (error) {
  console.error(error);
  failures.push('unexpected error');
}

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log('\nAll smoke checks passed');
