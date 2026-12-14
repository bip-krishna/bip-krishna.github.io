# Krishna Jha · Portfolio

The source for my personal portfolio at [krizn.me](https://krizn.me). This checkout serves its HTML, CSS, and JavaScript directly.

[Live site](https://krizn.me) · [Quick start](#quick-start) · [GitHub profile](https://github.com/bip-krishna)

## Quick start

```bash
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000).

## Project files

| File | Purpose |
| --- | --- |
| [`index.html`](index.html) | Main portfolio page |
| [`achievements.html`](achievements.html) | Education, achievements and technical skills |
| [`styles.css`](styles.css) | Layout and styling |
| [`script.js`](script.js) | Theme, clock, navigation and illustrations |
| [`projects.js`](projects.js) | GitHub sync, project details and streaming Code Chat |
| [`CNAME`](CNAME) | Custom domain for GitHub Pages |

## Projects

The three illustrated cards in `index.html` use their GitHub links to identify each repository. The remaining projects come from the GitHub API, with a 30-minute session cache. The filter in `renderRepos` omits featured projects, profile repositories and work that belongs under Experience.

Opening a project loads its README from GitHub. The [portfolio backend](https://github.com/bip-krishna/portfolio-ai-backend) supplies the file tree, summary and streamed chat replies. Keep API credentials on the server.
