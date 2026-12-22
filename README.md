# Car Radio for Spotify (Spicetify)

![Car Radio](previews/carRadio.png)

A retro car radio with a dot-matrix display, beat LEDs and sing-along lyrics. It has five radio faces, 10 colour presets and ten display modes.

![Night drive mode](previews/night.png)

New: NIGHT DRIVE. A neon road that speeds up on the beat, mountains made of the spectrum and a sun that works as a level meter. Press M to switch modes.

If you like Car Radio, a star on this page helps other people find it. Ideas and bugs: open an [issue](../../issues).


Open it:
- Click the Car Radio button in the Spotify bar.
- Press Ctrl+Alt+R to open or close it.

Keys while it is open:
- Esc: leave full screen or close. F: full screen.
- Space: play/pause. Up/Down arrow: volume. Left/Right arrow: seek 5 seconds.
- M: next display mode. D: next display text.
- 1 to 9 and 0: colour presets.
- R: next radio face. W: winter mode on/off.
- L: sing-along (chorus, full lyrics, off).

Main settings: radio face, colour preset, display mode, beat LEDs, sing-along, winter mode.

The heart button saves the current song to your Spotify library. Press it again to remove the song.

## Install

Marketplace: open the Spicetify Marketplace in Spotify, search for "Car Radio" and click Install.

Manual:
1. Copy `carRadio.js` to `%appdata%\spicetify\Extensions`.
2. Run `spicetify config extensions carRadio.js`.
3. Run `spicetify apply`.

## Performance

When Spotify is not the focused window (for example on a second screen while you play), it keeps running in a saver mode at 30 frames per second, so games keep most of their frame time. It only stops while Spotify is minimised or fully hidden.

## Privacy

- With sing-along on, Car Radio asks lrclib.net for lyrics and sends the song title, artist, album and duration. With sing-along off, nothing is sent.
- Cover images load from Spotify's CDN.
- Settings stay in Spotify's localStorage.
- No analytics. No accounts.

## More extensions by gergiooooo

They work well together:

- [Live DJ](https://github.com/gergiooooo/spicetify-live-dj): An animated DJ stage for Spotify: beat-synced lights, album-colour walls, lyrics, smooth transitions and an optional announcer (system voice).
- [Beat Flash](https://github.com/gergiooooo/spicetify-beat-flash): A glowing screen edge that flashes on the beat of the current Spotify song.

## License

MIT. See `LICENSE`.
