# Use the dev container

**Goal:** open, rebuild or reset the container your project runs in.

## Before you start

Podman and a running machine (`podman machine start`), and a project folder that contains the
`.devcontainer/` template from `tutorial/templates/`.

## Steps

### Open it in VS Code

1. Once, add this to your user settings (`settings.json`):

   <!-- example -->
   ```json
   "dev.containers.dockerPath": "podman"
   ```

2. Open the folder and choose **Reopen in Container**.

### Open it without VS Code

```bash
npx @devcontainers/cli up --workspace-folder . --docker-path podman
```

### Repeat the first-start setup

If the scaffold or the install failed, for example without network, run this inside the
container. It scaffolds only when there is no `package.json`, then installs:

```bash
bash .devcontainer/post-create.sh
```

### Rebuild after changing `devcontainer.json`

In VS Code choose **Dev Containers: Rebuild Container**.

### Reset `node_modules`

`node_modules` lives in a named volume, not in your folder. To start from empty, close the
container, remove the container and the volume, and open the folder again.

1. Find the container and the volume. The volume name is in `devcontainer.json` under `mounts`.

   ```bash
   podman ps -a --filter volume=my-gradebook-node-modules
   ```

2. Remove the container that command lists, by its ID or name.
3. Remove the volume:

   ```bash
   podman volume rm my-gradebook-node-modules
   ```

## Check

Inside the container, `npm run dev` serves the app at <http://localhost:5173>, and a saved change
shows up without a restart.

## See also

- [Setup](../concepts/00-setup.md): why a container, why a volume, why there is no port setting
- [Troubleshooting → Dev container](../lookup/troubleshooting.md#dev-container)
