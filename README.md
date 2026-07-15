# Fixed synchronized teleprompter

This version uses Node 20, Netlify's esbuild function bundler, and the current
@netlify/blobs dependency. It also displays Netlify's real error message.

## Replace the files in GitHub

1. Open your GitHub repository.
2. Upload everything inside this extracted folder and replace the old files.
3. Confirm GitHub shows this exact nested file:
   netlify/functions/session.mjs
4. Confirm the repository root shows:
   index.html
   package.json
   netlify.toml
5. Commit the changes.
6. In Netlify, open Deploys.
7. Choose Trigger deploy, then Clear cache and deploy site.

The nested session.mjs file is required for synchronization.
