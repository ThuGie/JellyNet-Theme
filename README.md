# JellyNet Theme

JellyNet adds a personalized homepage, category browser, and plugin drawer to Jellyfin Web. Viewers keep launching their official Jellyfin client. The enhanced interface appears in clients that load the server's transformed Jellyfin Web. Native interfaces such as Android TV, Roku, and Swiftfin continue to use their built-in layouts and Jellyfin user data.

## Install

1. Confirm your server is running Jellyfin **12.4** and **File Transformation** is active. JellyNet was tested with File Transformation 3.0.3.0.
2. Open **Dashboard → Plugins → Repositories** and add the following repository URL.

   ```text
   https://raw.githubusercontent.com/ThuGie/JellyNet-Theme/main/manifest.json
   ```

3. In the plugin catalog, install **JellyNet** and restart Jellyfin.
4. Open the installed **JellyNet** plugin's settings. Choose Everyone or select specific users, enable the theme, and save. Reload the affected clients.
5. Open Jellyfin as an enabled user. Use the hamburger to browse categories, open plugins, and choose **Customize Home**.

The drawer opens JellyTube through its existing web integration when available. To add Jellytomb and other plugin links, use the destination confirmed in your server's signed-in Jellyfin Web session. In the JellyNet plugin settings enter one item per line using `Name | URL`. Append `| admin` for administrator-only links. Native Jellyfin routes beginning with `#/`, server-relative paths, and HTTP(S) destinations are accepted. Jellyfin continues to enforce permissions at the destination.

To undo a rollout, disable JellyNet and reload Jellyfin Web. Keep File Transformation active for the other plugins that use it. Individual viewers can choose **Use standard Jellyfin home** from their Customize Home screen.

## Plugin menu discovery

The menu checks available plugin integrations each time it opens. It also discovers plugin links/buttons in Jellyfin's header and sidebar. Built-in navigation and admin-only destinations are filtered, and duplicate entries are merged. Backend-only plugins need to expose a web destination before they can appear.

Other web plugins can register a menu entry without changes to JellyNet:

```js
const unregister = window.JellyNetMenu.register({
  id: 'my-plugin', name: 'My Plugin', url: '#/my-plugin',
  available: () => Boolean(window.MyPlugin), adminOnly: false
});
// Call unregister() when removing the integration.
```

Use `open: () => MyPlugin.open()` instead of `url` for an interactive integration. Plugins loading before JellyNet can place the same entry in `(window.JellyNetMenuEntries ??= [])`. Availability is reevaluated when opening the menu; a failing availability check hides that entry.

Administrator-managed links remain supported. Bind one to an installed plugin using `Name | URL | plugin:PLUGIN-GUID`, optionally adding `| admin`. Bound links disappear when that plugin is inactive or uninstalled. Unbound external links and Jellyfin `menuLinks` remain deliberate static links; JellyNet does not guess whether arbitrary external services are installed.

## Make it yours

Open **Customize Home** in the hamburger. Choose Ruby Matinee (red), Midnight Premiere (navy), Carbon Cut (charcoal), Velvet Afterhours (plum), or Forest Encore (green). Selecting a palette previews it immediately. **Save my home** saves the palette with your shelves to your Jellyfin user preferences; it follows you to another compatible client. Leaving without saving discards the preview.

The shared palette applies to signed-in browsing, item pages, account settings, administration, and supported plugin panels. Disabled users and public sign-in pages keep the standard interface. Playback retains Jellyfin's controls with only Back and the title in the top toolbar.

## Build and release

Requires Node.js 24 or later and the .NET 10 SDK.

```sh
npm ci
npm run build
dotnet build --configuration Release
```

The compiled plugin is `bin/Release/net10.0/JellyNet.dll`. A manual installation puts the DLL in a dedicated directory beneath Jellyfin's plugin directory. Keep the companion DLL in that directory by itself so Jellyfin can manage versions cleanly.

GitHub Actions builds a ZIP on pushes and pull requests. To publish, update the four-part version in `JellyNet.csproj` and push a matching tag, for example `v1.0.1.0`. The workflow publishes the ZIP as a GitHub Release, verifies the checksum against the downloadable release asset and updates the repository manifest on the default branch. Existing versions remain in the catalog.

## Compatibility checks

Local staging uses Jellyfin 12.4 with File Transformation 3.0.3.0. Browser smoke checks cover connecting through the normal Jellyfin login, category and title navigation, Back focus restoration, keyboard drawer controls, cross-session layout sync, and restricted-library isolation. Before deploying broadly, verify your own plugin links, playback profiles, client builds, and performance on your reference devices, including physical Tizen and webOS devices where applicable.

Run `npm run verify:web` with `JELLYNET_URL`, `JELLYNET_USERNAME`, and `JELLYNET_PASSWORD` supplied through your environment. It uses installed Microsoft Edge; set `JELLYNET_BROWSER` to another Chromium executable if needed. Use an enabled test account. The audit discovers accessible library links and administrator routes, checks phone and desktop layouts, and exercises installed Requests, Spotify, and calendar reloads. It does not submit settings or start media playback. Never put credentials in a checked-in file.

Set `JELLYNET_PREVIEW=1` after `npm run build` to preview the local script, stylesheet, and startup guard against an existing JellyNet installation without uploading them. An unset preview flag audits the actual installed assets. Plugin dialogs, playback controls, device-specific input, and preference saves still need their separate functional checks; route-shell checks alone do not prove those interactions work.

Optionally set `JELLYNET_PLAYBACK_ITEM_ID` to a staging video fixture. The audit then starts playback and verifies Back and title, hidden duplicate headers and late plugin buttons, bottom controls, and returning to details at both viewport widths. This opt-in check updates the test account's playback progress.
