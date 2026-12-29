## Theme 1.3.4

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- Jellyfin Media Player (Mac, Windows, Linux) and other apps with an older engine: the cards of Home and Favorites answer to the pointer again, and the Request content page is drawn as elsewhere (posters, spacing, a single search field).
- Same engines: the watched and favourite marks on the cards, the spacing of Theme settings and of the plugin page, and the outline that shows where the keyboard is.
- French: "Demander un contenu" becomes "Demander du contenu".

## Theme 1.3.3

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- Request content: the list can be sorted by release date or by request date, either way round, as in the libraries. The choice is kept per account on each device.
- Jellyfin Desktop: the wheel's glide is much shorter (0.12 s instead of 0.3 s).

## Theme 1.3.2

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- Jellyfin Desktop: scrolling with the wheel is a glide instead of one jump per notch. Touchpads and reduced effects keep the previous scrolling.
- Jellyfin Desktop: far less to draw for each picture (the blurred previews of posters already shown, a layer as large as the window, a mask under the top bar are gone), to make unfinished pictures (black squares) rarer and shorter. The cause is in Qt, on Windows: it shows a picture before the graphics card has finished it.
- Home: its rows no longer appear over the billboard for a moment when you come back to it, and the billboard no longer stays behind a library that has just opened.
- Home: the billboard no longer changes by itself when the rows slide under a pointer at rest.

## Theme 1.3.1

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- Request content: the posters answer to the pointer as on the home page (zoom, shade, backlight and line in the accent colour), and their buttons have the same size and place. Change and Remove come with the pointer or the keyboard; a touch screen always shows them.
- Request content: smaller search field.

## Blackfrost 1.2.0, theme 1.3.0

New plugin version: update Blackfrost in Dashboard › Plugins, then restart Jellyfin. The theme needs it.

**Request content**

- Every title has its page, laid out like a title of the library: backdrop, summary, facts, seasons, cast, trailer, and the request itself. Click the poster or the name. What is already on the server opens Jellyfin's own page.
- A year between brackets shows that year only: `Dune (2021)`.
- Posters or thumbnails, remembered per account; posters are now exactly as wide as in Movies and Shows.
- The list can be filtered by type, and goes over several pages past the number of titles per page set in Settings › Display.
- The pointer on a profile picture shows the person's name at once.
- Administrators can give a request to another account: right click (long press on a phone) on the profile picture.
- Titles, posters and summaries follow the language chosen for the device on the plugin page, and "Translate titles too". Where TMDB has nothing in that language, the English text is used instead of an unreadable original title or an empty summary.
- Leaving the page brings it back to the list next time.
- Smaller buttons and profile pictures on the posters; TV: one stop per poster, the buttons are on the title's page.

## Blackfrost 1.1.0, theme 1.2.0

New plugin version: update Blackfrost in Dashboard › Plugins, then restart Jellyfin. The theme comes with it. (Theme 1.2.0 also installs on plugin 1.0, without the page below.)

- **Request content**: a new page, left of the magnifier in the top bar, under it in the side bar, and in the phone's bar. Search a film or a series on TMDB and ask for it.
  - Series are asked for by season, or all the seasons in one click. Each season says how many of its episodes are already here.
  - A series already here can be asked for again when a season is missing, or only announced: its poster says which one, and it comes ticked.
  - Everyone sees the list and who asked. Each person changes or removes their own requests; administrators can remove any.
  - What is already on the server, or already asked for, cannot be asked for again. The same work under another TMDB number is recognised by its IMDb or TheTVDB number; when only the title and the year match, the page asks.
  - A film, or a season whose aired episodes are all there, leaves the list by itself.
  - The page can be hidden, like any other entry of the bars. No API key and no other server needed.
- Jellyfin Desktop, black squares: the window is also drawn again when a poster or a backdrop arrives, and while the pointer moves.

## Theme 1.1.0

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- Poster under the pointer: the dark shade is shorter and lighter, the progress bar stays bright above it, and the other posters of the row no longer fade.
- Rows: hold the button and drag to move through them. A card answers to the pointer on its picture and its words only, not on the space around.
- The selection box of a card grows with the picture, and the backlight no longer gets cut above it.
- Player: every icon is on the middle of its disc (they sat 1.4 px too high), and the time under the pointer is white on a lighter glass.
- Jellyfin Desktop, black squares: a workaround. The window is drawn again right after each change, so that an unfinished picture is replaced. The theme settings window no longer lays an invisible layer over the page.
- The row arrows glide to the next title (Jellyfin Desktop jumped), and so does a click beside a scroll bar.
- Buttons with a white or pale accent are lighter, with dark text, instead of grey.
- With a white or grey accent, the accent scope is no longer offered: it only means something with a colour.

## Theme 1.0.9

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- **Theme settings** in the profile menu (Settings page on TV): everyone picks their own accent colour, poster corners, Play button, scroll bars, bar entries, billboard and next-episode delay. The choices show at once and are kept on the device, per account; theme updates and the server's settings never replace them. Administrators also get a link to the server's settings. This replaces the "Theme" section of Settings › Display, whose choices are kept.
- **Accent scope**: Standard (progress, selection, main button) or Extended (also secondary buttons, labels, hovers, menu icons, scroll bars), for the server or for oneself.
- **Next episode**: it starts 10 seconds after the "next episode" box shows, instead of at the very end of the file. The delay (3 to 60 s, or the end of the episode) is in Theme settings › Player, and on the plugin page for the whole server. Not shortened in SyncPlay.
- Fixed: with animations turned off in the system, "Start now" in that box did nothing.
- A note under the profile picture tells about it, until it is closed; then never again for that account.
- Posters: the green check and the red heart sit in the bottom right corner, and glide to their button when the pointer comes. No second check in the top corner any more; on phones and TV, where the card has no such button, it stays there, now centred in its disc.
- Movies and Shows pages: the check is green instead of red, the heart is an outline until the title is a favourite, and both marks stay when the pointer leaves, as on the home page and on Favorites.
- The zoom of a poster grows upwards, and its title is drawn above the zoom, the shadow and the backlight.
- Buttons in the accent colour are see-through, with a thin ring.
- Side bar: the entry of the current page, its tick and its glow follow the accent colour (lightened when it is too dark to be seen).
- The accent colour also reaches the handles of the progress and volume bars, the loading ring, the frame of the field being typed in, keyboard focus, the selected entry of the side menu and the disc of a user without a picture.
- Scroll bars of the page and of the rows are drawn by the theme: Jellyfin Desktop showed none. Drag the bar or click beside it.
- The poster under the pointer has a backlight in the accent colour in every mode, and a thin line that fades towards the top. Both are half as strong as in 1.0.8.

## Theme 1.0.8

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- Animations are 50 % faster (hovers, menus, windows, pages).
- "Display without effects" is now "Reduced effects", off by default (it does not help against the black squares of Jellyfin Desktop). The card under the pointer gets its backlight in the accent colour again.
- Billboard: the title runs up to 65 % of the window before a new line.

## Theme 1.0.7

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- "Display without effects": the card under the pointer gets a thin line in the accent colour, without the backlight of 1.0.6.

## Theme 1.0.6

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- Fixed: "Display without effects" never turned on in Jellyfin Desktop, which the theme did not recognise. It now removes every zoom, fade, blur and transition; the card under the pointer gets a backlight in the accent colour.
- Billboard: a long title is shown whole as long as there is room above it.
- Fixed: with the TV layout in a computer browser, or with animations turned off in the system, a film did not start.
- Menus: the highlighted row stays clear of the edges and follows the corners (sort, view and filter menus too).
- Alignment: season name over the title, tags and links, search icon, times in the player, page name on TV, focused Play button on TV, SyncPlay entry on phones, billboard on a phone held sideways.
- Side panel: the initial when the user has no picture.

## Theme 1.0.5

Theme only: installed from Blackfrost › Updates or at night, no new plugin version.

- Play button on posters: bottom left and smaller, or in the centre (new setting, Appearance).
- Rows: a scroll bar shows when the setting is on; the arrows move one title per click, quick clicks add up.
- "Display without effects" (Jellyfin Desktop) replaces "Menus without fade or veil": no zoom and no fade on cards either.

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
