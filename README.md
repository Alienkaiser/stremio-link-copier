# Stremio Link Copier starter

A Stremio add-on plus an Android-friendly companion page.

## Important limitation
A normal Stremio add-on cannot insert a Copy button into Torrentio's native source list or enumerate all add-ons installed in a Stremio account. This prototype queries Torrentio's public default endpoint directly; it does not read Anime Kitsu's installed configuration. It adds a LINK COPIER stream entry and passes through Torrentio's original stream entries.

The manifest and `externalUrl` launch behavior must be tested with the current Stremio Android client. This is a starter project, not a deployed or verified production add-on.

## Run
Requires Node.js 18+:
```sh
npm install
npm start
```
Open `http://localhost:7000` and `http://localhost:7000/manifest.json`.

## Deploy
Deploy to a Node.js host with HTTPS, then install `https://YOUR-HOST/manifest.json` through Stremio's Add-ons flow if supported by your app version.

Supports movie and series requests, IMDb/Kitsu-prefixed IDs when Torrentio supports them, magnet links, direct `.torrent` URLs, de-duplication, and copy-all. Only use sources you are authorized to access.
