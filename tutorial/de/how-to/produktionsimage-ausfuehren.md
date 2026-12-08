# Das Produktions-Image ausführen

**Ziel:** bauen, was du ausrollen würdest, es ausliefern und prüfen, dass es sich richtig verhält.

## Bevor du anfängst

`Containerfile`, `nginx.conf` und `.containerignore` sind vorhanden (Kapitel 20 oder
`reference/`). Die `podman`-Befehle laufen auf deinem Rechner, nicht im DevContainer.

## Schritte

1. Im DevContainer bauen und ansehen:

   ```bash
   npm run build
   ```

   ```bash
   npm run preview
   ```

   Die App unter <http://localhost:4173> durchklicken, dann die Vorschau beenden.

2. Auf deinem Rechner, im Projektordner, das Image bauen:

   ```bash
   podman build -t my-gradebook -f Containerfile .
   ```

3. Starten:

   ```bash
   podman run --rm -p 8080:80 my-gradebook
   ```

4. <http://localhost:8080/lecturer/subjects/f03> **direkt** aufrufen. Du musst die App bekommen,
   keinen 404.
5. Die Cache-Header prüfen, mit dem Namen einer Datei aus `dist/assets/`:

   ```bash
   curl -sI http://localhost:8080/assets/<datei>.js | grep -i cache-control
   ```

   ```bash
   curl -sI http://localhost:8080/index.html | grep -i cache-control
   ```

## Prüfen

- Der direkte Aufruf einer tiefen Route zeigt die App.
- Assets antworten mit `public, max-age=31536000, immutable`, `index.html` mit `no-cache`.
- Das Image enthält keine Quellen: `podman run --rm my-gradebook ls /usr/share/nginx/html`.

Um zu sehen, warum Schritt 4 zählt, kommentiere `try_files` in `nginx.conf` aus, baue neu und rufe
dieselbe Adresse noch einmal auf.

## Siehe auch

- [Build und Deployment](../konzepte/14-build-deployment.md): die zwei Stufen und der SPA-Fallback
