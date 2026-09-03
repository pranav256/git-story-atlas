# Git Story Atlas

A visual field guide to a public repository's recent commit history. Search for `owner/repo`, change branches, scan a two-week activity chart, filter by author, and search commit messages.

## Preview

![Git Story Atlas desktop preview](assets/preview-desktop.png)

[View the mobile preview](assets/preview-mobile.png).

## Run

Requires Node.js 18 or later. No packages to install.

```sh
npm start
```

Open the loopback URL printed by the server. The initial page is a clearly illustrative sample; use a public GitHub repository to load live commits. GitHub's unauthenticated API has rate limits, and this view loads up to 600 recent commits on the selected branch. The chart counts only loaded commits and groups timestamps by UTC date; it does not claim to include every commit in the 14-day window. Private repositories and older history are not included.

## Check

```sh
npm test
```

The app does not send repository data to a service other than GitHub's public API.
