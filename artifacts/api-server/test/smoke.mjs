#!/usr/bin/env node
/**
 * End-to-end smoke test for the running API + SPA server.
 *
 * Usage:
 *   BASE_URL=http://localhost:8080 node artifacts/api-server/test/smoke.mjs
 *
 * Requires a seeded database. Uses only global fetch (Node >= 22).
 * Exits with code 1 when any check fails.
 */

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:8080").replace(/\/+$/, "");
const DEMO_EMAIL = process.env.DEMO_EMAIL ?? "listener@tishe.local";

let passed = 0;
const failures = [];

function check(name, condition, details) {
  if (condition) {
    passed += 1;
    return true;
  }
  failures.push({ name, details });
  return false;
}

async function req(path, init = {}) {
  const headers = new Headers(init.headers ?? {});
  if (init.body && typeof init.body === "string" && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  headers.set("accept", "application/json");
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers,
    redirect: "manual",
  });
  const text = await response.text();
  let json = null;
  if ((response.headers.get("content-type") ?? "").includes("application/json")) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  return { response, status: response.status, headers: response.headers, text, json };
}

function json(path, init) {
  return req(path, init);
}

async function waitForReady(attempts = 20) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const { status } = await req("/readyz");
      if (status === 200) return true;
    } catch {
      // server not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

async function main() {
  if (!(await waitForReady())) {
    console.error(`Server at ${BASE_URL} is not ready (/readyz never returned 200).`);
    process.exit(1);
  }

  // ---------------------------------------------------------------------
  // Health + public API
  // ---------------------------------------------------------------------
  const health = await req("/healthz");
  check("GET /healthz -> 200", health.status === 200, health.status);

  const ready = await req("/readyz");
  check("GET /readyz -> 200", ready.status === 200, ready.status);

  const home = await json("/api/home");
  check("GET /api/home -> 200", home.status === 200, home.status);
  check(
    "GET /api/home exposes stats",
    Boolean(home.json?.stats) && typeof home.json.stats.tracks === "number",
    JSON.stringify(home.json?.stats ?? null),
  );
  check(
    "GET /api/home has track sections",
    Array.isArray(home.json?.newReleases) && Array.isArray(home.json?.popularTracks),
    Object.keys(home.json ?? {}).join(","),
  );

  const genres = await json("/api/genres");
  check("GET /api/genres -> 200", genres.status === 200, genres.status);
  check("GET /api/genres is a list", Array.isArray(genres.json?.genres), typeof genres.json);

  const tracks = await json("/api/tracks?limit=5");
  check("GET /api/tracks -> 200", tracks.status === 200, tracks.status);
  check("GET /api/tracks returns items", Array.isArray(tracks.json?.items), typeof tracks.json);
  check("GET /api/tracks respects limit", (tracks.json?.items ?? []).length <= 5, tracks.json?.items?.length);
  check("GET /api/tracks reports page", typeof tracks.json?.page === "number", tracks.json?.page);

  const seeded = tracks.json?.items?.[0] ?? null;
  check("Seed data contains at least one track", Boolean(seeded), null);

  if (seeded) {
    const detail = await json(`/api/tracks/${seeded.id}`);
    check("GET /api/tracks/:id -> 200", detail.status === 200, detail.status);
    check("Track detail has audio path", Boolean(detail.json?.audioPath), detail.json?.audioPath);

    const comments = await json(`/api/tracks/${seeded.id}/comments`);
    check("GET /api/tracks/:id/comments -> 200", comments.status === 200, comments.status);
    check("Comments payload is a list", Array.isArray(comments.json?.comments ?? comments.json), typeof comments.json);
  }

  const missingTrack = await json("/api/tracks/00000000-0000-0000-0000-000000000000");
  check("GET /api/tracks/:missing -> 404", missingTrack.status === 404, missingTrack.status);

  const artists = await json("/api/artists");
  check("GET /api/artists -> 200", artists.status === 200, artists.status);
  const artistList = artists.json?.artists ?? artists.json;
  check("GET /api/artists is non-empty", Array.isArray(artistList) && artistList.length > 0, Array.isArray(artistList) ? artistList.length : typeof artistList);

  if (Array.isArray(artistList) && artistList[0]) {
    const artist = await json(`/api/artists/${artistList[0].slug}`);
    check("GET /api/artists/:slug -> 200", artist.status === 200, artist.status);
    check("Artist detail includes tracks", Array.isArray(artist.json?.tracks), typeof artist.json?.tracks);
  }

  const missingArtist = await json("/api/artists/definitely-not-an-artist");
  check("GET /api/artists/:missing -> 404", missingArtist.status === 404, missingArtist.status);

  const playlists = await json("/api/playlists");
  check("GET /api/playlists -> 200", playlists.status === 200, playlists.status);

  const search = await json("/api/search?q=%D1%82%D0%B8%D1%85%D0%B8%D0%B9");
  check("GET /api/search -> 200", search.status === 200, search.status);
  check(
    "Search returns all three sections",
    Array.isArray(search.json?.tracks) && Array.isArray(search.json?.artists) && Array.isArray(search.json?.playlists),
    Object.keys(search.json ?? {}).join(","),
  );

  const emptySearch = await json("/api/search");
  check("GET /api/search without q -> 200", emptySearch.status === 200, emptySearch.status);

  const api404 = await json("/api/this-route-does-not-exist");
  check("GET /api/* unknown -> 404 JSON", api404.status === 404 && Boolean(api404.json?.error), api404.status);

  // ---------------------------------------------------------------------
  // Auth
  // ---------------------------------------------------------------------
  const anonFavorites = await json("/api/library/favorites");
  check("GET /api/library/favorites anonymous -> 401", anonFavorites.status === 401, anonFavorites.status);

  const anonStudio = await json("/api/studio/stats");
  check("GET /api/studio/stats anonymous -> 401", anonStudio.status === 401, anonStudio.status);

  const anonProfile = await json("/api/me/profile");
  check("GET /api/me/profile anonymous -> 401", anonProfile.status === 401, anonProfile.status);

  const badLogin = await json("/api/auth/dev-login", {
    method: "POST",
    body: JSON.stringify({ email: "someone@example.com" }),
  });
  check("POST /api/auth/dev-login rejects foreign domain", badLogin.status === 400, badLogin.status);

  const login = await json("/api/auth/dev-login", {
    method: "POST",
    body: JSON.stringify({ email: DEMO_EMAIL }),
  });
  const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0];
  check("POST /api/auth/dev-login -> 200", login.status === 200, login.status);
  check("POST /api/auth/dev-login sets a session cookie", cookie.includes("="), cookie ? "present" : "missing");
  check("POST /api/auth/dev-login returns the user", login.json?.user?.email === DEMO_EMAIL, login.json?.user?.email);

  const authHeaders = cookie ? { cookie } : {};

  const me = await json("/api/auth/user", { headers: authHeaders });
  check("GET /api/auth/user with cookie -> user", me.json?.user?.email === DEMO_EMAIL, me.json?.user?.email ?? me.status);

  const favorites = await json("/api/library/favorites", { headers: authHeaders });
  check("GET /api/library/favorites authenticated -> 200", favorites.status === 200, favorites.status);
  check("Favorites payload is a list", Array.isArray(favorites.json?.tracks ?? favorites.json), typeof favorites.json);

  if (seeded) {
    const addFav = await req(`/api/tracks/${seeded.id}/favorite`, { method: "PUT", headers: authHeaders });
    check("PUT /api/tracks/:id/favorite -> 204", addFav.status === 204, addFav.status);

    const afterAdd = await json("/api/library/favorites", { headers: authHeaders });
    const favList = afterAdd.json?.tracks ?? afterAdd.json ?? [];
    check(
      "Favorites include the added track",
      favList.some((item) => item.id === seeded.id),
      favList.length,
    );

    const removeFav = await req(`/api/tracks/${seeded.id}/favorite`, { method: "DELETE", headers: authHeaders });
    check("DELETE /api/tracks/:id/favorite -> 204", removeFav.status === 204, removeFav.status);

    const removeMissing = await req("/api/tracks/00000000-0000-0000-0000-000000000000/favorite", {
      method: "DELETE",
      headers: authHeaders,
    });
    check("DELETE favorite on missing track -> 404", removeMissing.status === 404, removeMissing.status);

    const created = await json(`/api/tracks/${seeded.id}/comments`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ body: "smoke-test reaction", timestampSeconds: 12 }),
    });
    check("POST /api/tracks/:id/comments -> 201", created.status === 201, created.status);
    check("Created comment echoes body", created.json?.body === "smoke-test reaction", created.json?.body);

    const emptyComment = await json(`/api/tracks/${seeded.id}/comments`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ body: "" }),
    });
    check("POST empty comment -> 400", emptyComment.status === 400, emptyComment.status);

    if (created.json?.id) {
      const removed = await req(`/api/comments/${created.json.id}`, { method: "DELETE", headers: authHeaders });
      check("DELETE /api/comments/:id -> 204", removed.status === 204, removed.status);
    }
  }

  const badJson = await json("/api/auth/dev-login", { method: "POST", body: "{not json" });
  check("Malformed JSON -> 400", badJson.status === 400, badJson.status);

  // ---------------------------------------------------------------------
  // Self-service registration (password auth)
  // ---------------------------------------------------------------------
  const methods = await json("/api/auth/methods");
  check("GET /api/auth/methods -> 200", methods.status === 200, methods.status);
  check(
    "Password auth is advertised",
    methods.json?.password === true,
    JSON.stringify(methods.json ?? null),
  );

  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const newEmail = `smoke-${stamp}@tishe.local`;
  const password = "smoke-pass-123";
  const nextPassword = "smoke-pass-456";

  const weakRegister = await json("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email: newEmail, password: "short" }),
  });
  check("POST /api/auth/register weak password -> 400", weakRegister.status === 400, weakRegister.status);

  const register = await json("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email: newEmail, password, firstName: "Smoke" }),
  });
  const registerCookie = (register.headers.get("set-cookie") ?? "").split(";")[0];
  check("POST /api/auth/register -> 201", register.status === 201, register.status);
  check("Register returns the new user", register.json?.user?.email === newEmail, register.json?.user?.email);
  check("Register sets a session cookie", registerCookie.includes("="), registerCookie ? "present" : "missing");
  check(
    "Register never leaks password hashes",
    !register.text.includes("passwordHash") && !register.text.includes("password_hash"),
    "hash leaked",
  );

  const duplicate = await json("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email: newEmail.toUpperCase(), password }),
  });
  check("Duplicate registration -> 409", duplicate.status === 409, duplicate.status);

  // A password-protected account must never be reachable through the
  // passwordless demo endpoint, even when it lives on the demo domain.
  const demoBypass = await json("/api/auth/dev-login", {
    method: "POST",
    body: JSON.stringify({ email: newEmail }),
  });
  check(
    "Demo login cannot bypass a password account -> 403/404",
    demoBypass.status === 403 || demoBypass.status === 404,
    demoBypass.status,
  );

  const accountsList = await json("/api/auth/accounts");
  if (accountsList.status === 200) {
    check(
      "Demo account list hides password-protected accounts",
      !(accountsList.json?.accounts ?? []).some(
        (account) => account.email === newEmail,
      ),
      (accountsList.json?.accounts ?? []).length,
    );
  }

  const wrongPassword = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: newEmail, password: "definitely-wrong" }),
  });
  check("POST /api/auth/login wrong password -> 401", wrongPassword.status === 401, wrongPassword.status);

  const passwordLogin = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: newEmail, password }),
  });
  const passwordCookie = (passwordLogin.headers.get("set-cookie") ?? "").split(";")[0];
  check("POST /api/auth/login -> 200", passwordLogin.status === 200, passwordLogin.status);
  check("Login sets a session cookie", passwordCookie.includes("="), passwordCookie ? "present" : "missing");

  const newAuth = passwordCookie ? { cookie: passwordCookie } : {};
  const newMe = await json("/api/auth/user", { headers: newAuth });
  check("GET /api/auth/user for new account", newMe.json?.user?.email === newEmail, newMe.json?.user?.email ?? newMe.status);

  const newProfile = await json("/api/me/profile", { headers: newAuth });
  check("GET /api/me/profile auto-creates a profile", newProfile.status === 200, newProfile.status);
  check("Auto-created profile has a handle", Boolean(newProfile.json?.handle), newProfile.json?.handle);

  // A brand-new account owns no artist, so the studio must stay closed.
  const newStudio = await json("/api/studio/stats", { headers: newAuth });
  check(
    "GET /api/studio/stats for a fresh listener -> 403/404",
    newStudio.status === 403 || newStudio.status === 404,
    newStudio.status,
  );

  const wrongCurrent = await json("/api/auth/password", {
    method: "POST",
    headers: newAuth,
    body: JSON.stringify({ currentPassword: "nope-nope-nope", newPassword: nextPassword }),
  });
  check("POST /api/auth/password wrong current -> 403", wrongCurrent.status === 403, wrongCurrent.status);

  const changed = await json("/api/auth/password", {
    method: "POST",
    headers: newAuth,
    body: JSON.stringify({ currentPassword: password, newPassword: nextPassword }),
  });
  const changedCookie = (changed.headers.get("set-cookie") ?? "").split(";")[0];
  check("POST /api/auth/password -> 200", changed.status === 200, changed.status);
  check("Password change rotates the session", changedCookie.includes("=") && changedCookie !== passwordCookie, "cookie");

  const oldPasswordLogin = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: newEmail, password }),
  });
  check("Old password no longer works -> 401", oldPasswordLogin.status === 401, oldPasswordLogin.status);

  const newPasswordLogin = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: newEmail, password: nextPassword }),
  });
  const finalCookie = (newPasswordLogin.headers.get("set-cookie") ?? "").split(";")[0];
  check("New password works -> 200", newPasswordLogin.status === 200, newPasswordLogin.status);
  const finalAuth = finalCookie ? { cookie: finalCookie } : {};

  // Denormalised counters must survive account deletion: the DB cascade drops
  // rows, but tracks.like_count / comment_count have to be recomputed.
  let counterBaseline = null;
  if (seeded) {
    const before = await json(`/api/tracks/${seeded.id}`);
    counterBaseline = {
      likeCount: before.json?.likeCount ?? 0,
      commentCount: before.json?.commentCount ?? 0,
    };

    await req(`/api/tracks/${seeded.id}/favorite`, {
      method: "PUT",
      headers: finalAuth,
    });
    await json(`/api/tracks/${seeded.id}/comments`, {
      method: "POST",
      headers: finalAuth,
      body: JSON.stringify({ body: "smoke cascade counter", timestampSeconds: 3 }),
    });

    const during = await json(`/api/tracks/${seeded.id}`);
    check(
      "Like/comment counters increment for a new account",
      during.json?.likeCount === counterBaseline.likeCount + 1 &&
        during.json?.commentCount === counterBaseline.commentCount + 1,
      JSON.stringify({
        likeCount: during.json?.likeCount,
        commentCount: during.json?.commentCount,
        baseline: counterBaseline,
      }),
    );
  }

  const badDelete = await req("/api/auth/me", {
    method: "DELETE",
    headers: finalAuth,
    body: JSON.stringify({ password: "still-wrong" }),
  });
  check("DELETE /api/auth/me wrong password -> 403", badDelete.status === 403, badDelete.status);

  const deleted = await req("/api/auth/me", {
    method: "DELETE",
    headers: finalAuth,
    body: JSON.stringify({ password: nextPassword }),
  });
  check("DELETE /api/auth/me -> 204", deleted.status === 204, deleted.status);

  const afterDelete = await json("/api/auth/user", { headers: finalAuth });
  check("Deleted session is invalidated", afterDelete.json?.user === null, JSON.stringify(afterDelete.json ?? null));

  const afterDeleteLogin = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: newEmail, password: nextPassword }),
  });
  check("Deleted account cannot log in -> 401", afterDeleteLogin.status === 401, afterDeleteLogin.status);

  if (seeded && counterBaseline) {
    const restored = await json(`/api/tracks/${seeded.id}`);
    check(
      "Deleting an account restores like/comment counters",
      restored.json?.likeCount === counterBaseline.likeCount &&
        restored.json?.commentCount === counterBaseline.commentCount,
      JSON.stringify({
        likeCount: restored.json?.likeCount,
        commentCount: restored.json?.commentCount,
        baseline: counterBaseline,
      }),
    );
  }

  // ---------------------------------------------------------------------
  // Uploads
  // ---------------------------------------------------------------------
  const svgUpload = await json("/api/storage/uploads/request-url", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ name: "x.svg", size: 1024, contentType: "image/svg+xml" }),
  });
  check("Upload request with SVG -> 400", svgUpload.status === 400, svgUpload.status);

  const audioUpload = await json("/api/storage/uploads/request-url", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ name: "demo.mp3", size: 1024, contentType: "audio/mpeg" }),
  });
  check("Upload request with audio/mpeg -> 200", audioUpload.status === 200, audioUpload.status);
  check("Upload request returns a URL", Boolean(audioUpload.json?.uploadURL), Object.keys(audioUpload.json ?? {}).join(","));

  // .m4a is reported as audio/x-m4a by some browsers and with no type at all
  // by others, so the API must accept the alias and store a canonical audio/mp4.
  const m4aUpload = await json("/api/storage/uploads/request-url", {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ name: "demo.m4a", size: 10, contentType: "audio/x-m4a" }),
  });
  check("Upload request with audio/x-m4a alias -> 200", m4aUpload.status === 200, m4aUpload.status);
  check(
    "M4A upload keeps the .m4a extension",
    (m4aUpload.json?.objectPath ?? "").endsWith(".m4a"),
    m4aUpload.json?.objectPath,
  );

  if (m4aUpload.status === 200 && m4aUpload.json?.uploadURL) {
    const put = await req(m4aUpload.json.uploadURL, {
      method: "PUT",
      headers: { ...authHeaders, "content-type": "audio/x-m4a" },
      body: "0123456789",
    });
    check("PUT m4a bytes -> 204", put.status === 204, put.status);

    const streamed = await req(`/api/storage${m4aUpload.json.objectPath}`, {
      headers: { ...authHeaders, range: "bytes=0-3" },
    });
    check("GET uploaded m4a -> 206", streamed.status === 206, streamed.status);
    check(
      "Uploaded m4a is served as audio/mp4",
      (streamed.headers.get("content-type") ?? "").includes("audio/mp4"),
      streamed.headers.get("content-type"),
    );
    check(
      "Uploaded m4a honours Range",
      streamed.headers.get("content-range") === "bytes 0-3/10",
      streamed.headers.get("content-range"),
    );
  }

  const anonUpload = await json("/api/storage/uploads/request-url", {
    method: "POST",
    body: JSON.stringify({ name: "demo.mp3", size: 1024, contentType: "audio/mpeg" }),
  });
  check("Upload request anonymous -> 401", anonUpload.status === 401, anonUpload.status);

  // ---------------------------------------------------------------------
  // SEO + SPA fallback
  // ---------------------------------------------------------------------
  const robots = await req("/robots.txt");
  check("GET /robots.txt -> 200", robots.status === 200, robots.status);
  check("robots.txt mentions sitemap", robots.text.includes("Sitemap:"), robots.text.slice(0, 60));

  const sitemap = await req("/sitemap.xml");
  check("GET /sitemap.xml -> 200", sitemap.status === 200, sitemap.status);
  check("sitemap.xml is a urlset", sitemap.text.includes("<urlset"), sitemap.text.slice(0, 60));

  const homeHtml = await req("/", { headers: { accept: "text/html" } });
  check("GET / -> 200 HTML", homeHtml.status === 200 && homeHtml.text.includes("<!doctype html"), homeHtml.status);
  check("GET / has SEO title", /<title>[^<]+<\/title>/.test(homeHtml.text), "title");
  check("GET / has og:title", homeHtml.text.includes('property="og:title"'), "og:title");
  check("GET / sends CSP header", Boolean(homeHtml.headers.get("content-security-policy")), homeHtml.headers.get("content-security-policy"));

  if (seeded) {
    const trackHtml = await req(`/tracks/${seeded.id}`, { headers: { accept: "text/html" } });
    check("GET /tracks/:id HTML -> 200", trackHtml.status === 200, trackHtml.status);
    check("Track page has canonical", trackHtml.text.includes('rel="canonical"'), "canonical");
    check("Track page has JSON-LD", trackHtml.text.includes("application/ld+json"), "ld+json");
  }

  const missingHtml = await req("/tracks/00000000-0000-0000-0000-000000000000", { headers: { accept: "text/html" } });
  check("GET /tracks/:missing HTML -> 404", missingHtml.status === 404, missingHtml.status);

  const unknownPage = await req("/definitely-not-a-page", { headers: { accept: "text/html" } });
  check("GET /unknown HTML -> 404", unknownPage.status === 404, unknownPage.status);

  // ---------------------------------------------------------------------
  // Report
  // ---------------------------------------------------------------------
  const total = passed + failures.length;
  console.log(`\n${passed}/${total} checks passed`);
  if (failures.length > 0) {
    console.log("\nFailures:");
    for (const failure of failures) {
      console.log(`  - ${failure.name}${failure.details === undefined ? "" : ` (got: ${JSON.stringify(failure.details)})`}`);
    }
    process.exit(1);
  }
  console.log("All smoke checks passed.");
}

main().catch((error) => {
  console.error("Smoke test crashed:", error);
  process.exit(1);
});
