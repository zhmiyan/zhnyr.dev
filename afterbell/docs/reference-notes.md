# What Afterbell takes from Frozen Throne

Frozen Throne’s public menu offers Survival Mode; the regular Start Game button is labeled “Coming Soon.”[1]
The entry loads menu audio before starting; its game object sets up the Three.js renderer and camera and advances the currently active level.[2][3]
Keyboard, mouse and touch feed the same actions; held attacks are supported. The player’s swing has separate wind-up, strike and recovery timings, rather than firing everything at the instant the player clicks.[4][5]
The survival level brings enemy waves, pickups, environmental hazards, upgrades and allies into the same encounter.[6]

My design takeaway is to keep the readable commitment of a swing and the pleasure of choosing a run upgrade, without importing the whole survival mode. In Afterbell a dash is an opportunity to catch a sound wave and carry its note somewhere. Swatting a moth makes space but does not advance the route. The first shift has a legible finish: personally board the tram you called.

Scope: this was a reading of publicly served client files, not a private source repository or a completed hands-on run of Frozen Throne. Its live instance did not get past loading in my browser. No source files, characters, models, music or map layouts from Frozen Throne are in Afterbell. The public Three.js package is a separately obtained MIT dependency.

## Sources

[1] https://jon-snow-adventures.vercel.app
[2] https://jon-snow-adventures.vercel.app/assets/js/main.js
[3] https://jon-snow-adventures.vercel.app/assets/js/core/Game.js
[4] https://jon-snow-adventures.vercel.app/assets/js/controls.js
[5] https://jon-snow-adventures.vercel.app/assets/js/entities/Player.js
[6] https://jon-snow-adventures.vercel.app/assets/js/levels/Survival.js
