## Blackfrost 1.0.1

- Fixed: behind a proxy that keeps `.js` files in the browser (Cloudflare's Browser Cache TTL), new settings and theme versions could take hours to show. The loader's address now changes with them.
- Built-in theme 1.0.4:
  - The settings page loads again after a change to the theme, so it shows at once.
  - Languages: search box for devices and users.
  - Top bar: with more than four entries, Home and Favorites keep their icon only.
  - Fixed: the poster corners setting is applied to wide cards too.
  - Fixed: right after an update, the theme could spill over the dashboard when it was the first page opened.
  - Logo: drop or paste an image (Jellyfin Desktop opens no file window). An image link is copied on the server, so it cannot expire.
  - Fixed: the theme reports the display language of the device again.
  - Preview: a long top bar is no longer cut.
