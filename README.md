# GHOST Fund HQ

A Netlify-ready online savings tracker for earning the 2026 GHOST E‑Teru e-MTB by building websites.

## What it does

- Tracks the bike target, default `£2,199`
- Tracks website jobs at the default rate of `£330`
- Shows mission levels, progress bar, paid jobs, boosts and checklist items
- Saves online using a Netlify Function plus Netlify Blobs
- Uses a sync code so the same plan can be opened on another device

## Important

This is a fun personal tracker, not a banking app. Do not store private financial data, card details, addresses or passwords in it.

Anyone who knows your sync code could load that budget, so keep the code private.

## Files

```txt
index.html
assets/styles.css
assets/app.js
netlify/functions/budget.mjs
netlify.toml
package.json
```

## Deploy to Netlify

1. Make a new GitHub repo.
2. Upload all files from this folder.
3. Go to Netlify and choose **Add new project**.
4. Connect the GitHub repo.
5. Build command: leave blank or use `npm install`.
6. Publish directory: `.`
7. Deploy.

Netlify should detect and deploy the function from:

```txt
netlify/functions/budget.mjs
```

The API route is:

```txt
/api/budget
```

## Local testing

Install the Netlify CLI and dependencies:

```bash
npm install
npx netlify dev
```

Then open the local URL Netlify gives you.

Local Blobs testing may use a local/sandboxed store. The real online saving happens once the site is deployed to Netlify.

## Customising

In the app, click **Edit target** to change:

- Bike name
- Bike price
- Website price
- Emergency/reserve target

You can also edit the default values in `assets/app.js` and `netlify/functions/budget.mjs`.
