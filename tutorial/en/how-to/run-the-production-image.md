# Run the production image

**Goal:** build what you would ship, serve it, and check that it behaves.

## Before you start

`Containerfile`, `nginx.conf` and `.containerignore` exist (chapter 20, or `reference/`). The
`podman` commands run on your machine, not inside the dev container.

## Steps

1. Inside the dev container, build and preview:

   ```bash
   npm run build
   ```

   ```bash
   npm run preview
   ```

   Click through the app at <http://localhost:4173>, then stop the preview.

2. On your machine, in the project folder, build the image:

   ```bash
   podman build -t my-gradebook -f Containerfile .
   ```

3. Run it:

   ```bash
   podman run --rm -p 8080:80 my-gradebook
   ```

4. Open <http://localhost:8080/lecturer/subjects/f03> **directly**. You must get the app, not a
   404.
5. Check the cache headers, with the name of one file from `dist/assets/`:

   ```bash
   curl -sI http://localhost:8080/assets/<file>.js | grep -i cache-control
   ```

   ```bash
   curl -sI http://localhost:8080/index.html | grep -i cache-control
   ```

## Check

- The direct visit to a deep route shows the app.
- Assets answer `public, max-age=31536000, immutable`, `index.html` answers `no-cache`.
- The image contains no sources: `podman run --rm my-gradebook ls /usr/share/nginx/html`.

To see why step 4 matters, comment out `try_files` in `nginx.conf`, rebuild, and open the same
address again.

## See also

- [Build and deployment](../concepts/14-build-deployment.md): the two stages and the SPA fallback
