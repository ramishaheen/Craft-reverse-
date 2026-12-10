# Labs (lab.ramishaheen.cloud)

Static site, no build step: Rover Lab (`rover/`), Systems Lab (`systems/`) and Lens Lab (`lens/`, depth of field and exposure) behind one shell (`index.html`,
`js/app.js`, `css/theme.css`). Theme follows ramishaheen.cloud (light by default). Test locally with
`python3 -m http.server` from this folder; the simulation contract is in `systems/kit/README.md`.

- Every `<script>` in `index.html` keeps `data-cfasync="false"` (Cloudflare Rocket Loader is on for the zone).
- This repository is public: never commit tokens, keys, server addresses or server paths here.
- Server, DNS, credentials and the deploy procedure are documented in `CLAUDE.md` of the private
  repository `ramishaheen/ramiwebsite`. API tokens are saved as network secrets on the Claude Code cloud
  environment "Videos", never in files.
