// Read-only browser audit. Credentials are supplied through environment variables.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = process.env.JELLYNET_URL?.replace(/\/$/, '');
if (!base || !process.env.JELLYNET_USERNAME || !process.env.JELLYNET_PASSWORD) {
  throw new Error('Set JELLYNET_URL, JELLYNET_USERNAME, and JELLYNET_PASSWORD. Use an enabled test user.');
}

(async () => {
  const browser = await chromium.launch(process.env.JELLYNET_BROWSER
    ? { executablePath: process.env.JELLYNET_BROWSER, headless: true }
    : { channel: 'msedge', headless: true });
  try {
    const context = await browser.newContext();
    if (process.env.JELLYNET_PREVIEW === '1') {
      await context.route('**/JellyNet/assets/**/jellynet.js', route => route.fulfill({ path: path.join(root, 'dist/jellynet.js'), contentType: 'text/javascript' }));
      await context.route('**/JellyNet/assets/**/jellynet.css', route => route.fulfill({ path: path.join(root, 'web/jellynet.css'), contentType: 'text/css' }));
      const boot = fs.readFileSync(path.join(root, 'Plugin.cs'), 'utf8').split('const string boot = """')[1].split('""";')[0];
      await context.route(url => /\/web\/(?:index\.html)?$/.test(url.pathname), async route => {
        const response = await route.fetch();
        await route.fulfill({ response, body: (await response.text()).replace('</head>', boot + '</head>') });
      });
    }
    const page = await context.newPage();
    await page.goto(base + '/web/#/login');
    await page.locator('input[autocomplete=username],input[name=username],input[type=text]').first().fill(process.env.JELLYNET_USERNAME);
    await page.locator('input[type=password]').fill(process.env.JELLYNET_PASSWORD);
    await page.locator('input[type=password]').press('Enter');
    await page.locator('.jn-hamburger').waitFor();
    const startupBackground = await page.evaluate(() => localStorage.getItem('jellynet-startup-bg:' + location.pathname.replace(/\/web(?:\/.*)?$/, '')));
    assert.match(startupBackground || '', /^#[0-9a-f]{6}$/i, 'Saved startup palette must be cached');
    await page.addInitScript(() => {
      window.jellynetStartupFrames = [];
      new MutationObserver(() => {
        if (document.documentElement?.classList.contains('jn-preparing')) window.jellynetStartupFrames.push(getComputedStyle(document.documentElement).backgroundColor);
      }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    });
    await page.reload();
    await page.locator('.jn-hamburger').waitFor();
    const expectedStartup = 'rgb(' + startupBackground.slice(1).match(/../g).map(value => parseInt(value, 16)).join(', ') + ')';
    const startupFrames = await page.evaluate(() => window.jellynetStartupFrames);
    assert.ok(startupFrames.length > 0 && startupFrames.every(color => color === expectedStartup), 'Refresh must retain the saved palette before the homepage mounts');
    console.log('PASS saved startup palette on refresh');
    await page.waitForTimeout(1200);
    const inventory = await page.evaluate(async () => {
      const headers = {}; ApiClient.setRequestHeaders(headers);
      const get = route => fetch(ApiClient.getUrl(route), { headers }).then(response => {
        if (!response.ok) throw new Error(route + ': ' + response.status);
        return response.json();
      });
      const userId = ApiClient.getCurrentUserId();
      const [views, user, items] = await Promise.all([
        get('UserViews?userId=' + userId), get('Users/' + userId),
        get('Users/' + userId + '/Items?Recursive=true&IncludeItemTypes=Movie,Series&Limit=1')
      ]);
      return { userId, views: views.Items, admin: user.Policy.IsAdministrator, item: items.Items[0]?.Id,
        plugins: { requests: !!window.jellySeerrPlugin, spotify: !!window.jellySpotPlugin, calendar: !!window.jellySeerrCalendar } };
    });
    const routes = new Set(['home', ...['movies', 'series', 'categories', 'search', 'customize'].map(view => 'home?jellynet=' + view), 'mypreferencesmenu', 'playlists']);
    for (const route of ['mypreferencesdisplay', 'mypreferenceshome', 'mypreferencesplayback', 'mypreferencessubtitles', 'mypreferencescontrols', 'userprofile', 'quickconnect']) routes.add(route + '?userId=' + inventory.userId);
    if (inventory.item) routes.add('details?id=' + inventory.item);
    for (const view of inventory.views) {
      const route = { movies: 'movies', tvshows: 'tv', music: 'music', books: 'books', boxsets: 'boxsets', livetv: 'livetv', playlists: 'playlists' }[view.CollectionType] ?? 'mixed';
      routes.add(route + '?topParentId=' + view.Id + '&collectionType=' + (view.CollectionType || 'mixed'));
    }
    if (inventory.admin) {
      await page.goto(base + '/web/#/dashboard');
      await page.waitForTimeout(1200);
      for (const href of await page.locator('a[href]').evaluateAll(links => links.map(link => link.getAttribute('href')))) {
        if (/^#\/(dashboard|configurationpage|metadata)(?:[/?]|$)/.test(href)) routes.add(href.slice(2));
      }
    }
    let checks = 0;
    if (process.env.JELLYNET_PLAYBACK_ITEM_ID) {
      await page.goto(base + '/web/#/details?id=' + encodeURIComponent(process.env.JELLYNET_PLAYBACK_ITEM_ID));
      await page.locator('.mainDetailButtons .btnPlay:visible').first().click();
      await page.waitForFunction(() => document.querySelector('video')?.currentTime > 1, null, { timeout: 20000 });
      for (const width of [430, 1440]) {
        await page.setViewportSize({ width, height: 950 });
        await page.mouse.move(100, 180);
        await page.locator('.jn-player-header').evaluate(header => {
          const button = document.createElement('button');
          button.className = 'jellynet-test-plugin-button';
          button.style.visibility = 'visible';
          header.append(button);
        });
        assert.equal(await page.locator('.osdHeader button:visible').count(), 1, 'Only Back may appear in the top overlay');
        assert.equal(await page.locator('.jn-player-title:visible').count(), 1, 'Playback title must remain visible');
        assert.equal(await page.locator('.osdHeader:not(.jn-player-header):visible').count(), 0, 'Legacy playback header must stay hidden');
        assert.equal(await page.locator('.jellynet-test-plugin-button:visible').count(), 0, 'Late plugin buttons must stay hidden');
        assert.ok(await page.locator('.videoOsdBottom button:visible,.videoOsdBottom-maincontrols button:visible').count() > 0, 'Bottom playback controls must remain available');
        await page.locator('.jellynet-test-plugin-button').evaluateAll(buttons => buttons.forEach(button => button.remove()));
      }
      await page.locator('.jn-player-back:visible').click();
      await page.locator('.jn-detail-chrome').waitFor();
      console.log('PASS playback overlay, late plugin injection, bottom controls, and Back');
    }
    for (const width of [430, 1440]) {
      await page.setViewportSize({ width, height: 950 });
      for (const route of routes) {
        await page.goto(base + '/web/#/' + route);
        await page.locator('body.jn-enabled .jn-bar').waitFor();
        await page.waitForTimeout(1300);
        assert.equal(await page.locator('html.jn-preparing').count(), 0, route);
        assert.equal(await page.locator('.jn-bar:visible').count(), 1, route);
        assert.equal(await page.locator('.skinHeader:visible,header.MuiAppBar-root:visible').count(), 0, route);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), route + ': overflow');
        assert.ok(!/Pagina niet gevonden|Page not found/i.test(await page.locator('body').innerText()), route + ': invalid route');
        checks++;
      }
      for (const [plugin, present] of Object.entries(inventory.plugins)) {
        if (!present) continue;
        console.log('Checking ' + plugin + ' at ' + width + 'px');
        await page.goto(base + '/web/#/home?jellynet=' + plugin);
        await page.waitForFunction(() => document.querySelector('.jn-requests-active')?.textContent.trim().length > 80 && !document.querySelector('.jn-requests-status'), null, { timeout: 18000 });
        await page.reload();
        await page.waitForFunction(() => document.querySelector('.jn-requests-active')?.textContent.trim().length > 80 && !document.querySelector('.jn-requests-status'), null, { timeout: 18000 });
        await page.locator('.jn-bar').getByText('Home', { exact: true }).click();
        await page.locator('.jn-home').waitFor();
      }
      console.log('PASS ' + width + 'px: ' + routes.size + ' routes, installed plugin reloads and Home navigation');
    }
    console.log('PASS ' + checks + ' route checks. No configuration, preferences, or media were changed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
