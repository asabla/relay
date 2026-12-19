# Relay showcase

Run these commands from the repository root with Node.js 24.

```sh
npm ci
npm run preview:pages
```

Open [the showcase](http://127.0.0.1:8080/relay/). The preview serves only the generated site. The five views use relative URLs so the same files work at the project path on GitHub Pages. The simulator generates its data locally. Use `npm run demo:otel` separately to test an OpenTelemetry sender.

## Try the HTML viewer

On the system map, choose **Explore sample map** to open the [checkout example](http://127.0.0.1:8080/relay/checkout.html). Select **Order service** to inspect its connections, then choose **Explore inside** to see **Validator**. Use **Checkout platform** above the map to return to the overview.

The [map guide](../docs/exploration.md#navigate-an-offline-export) covers the viewer controls. **Create a map** on the homepage opens the [CLI walkthrough](../README.md#create-your-first-map).

## Replay a local recording

Open [Flight lab](http://127.0.0.1:8080/relay/lab.html). Select a component. Open **Edit**, change its label or zone and choose **Apply**. Use **Undo** to reverse the edit. Open **Project** and choose **Save project** to keep the source. Open **Map tools** to save an SVG. If the view has component descriptions, select **Include notes** to print them. Follow the [recording example](../docs/exploration.md#explore-a-recorded-request) to load data from the SDK.

## Follow a frame

Choose **Play** on the system map. Each segment above a stage represents one connection. The taller orange segment marks the current step. The counter shows the step number and the source and destination IDs. Select **Decode** to pause at the first worker, then use **Step** to compare the two workers. **Slow decode** moves the latency reading past the white limit marker.

## Compare retries

Open [Simulation](http://127.0.0.1:8080/relay/simulation.html) and select **Orbit EXT #1** in the trace. The clock stops and frame 02 stays selected. Compare the retry delays for **Orbit EXT #1** and **Orbit EXT #2**. Select **Complete** to see the third call succeed. On a phone, use the event menu beside **Step**. Choose **Follow** in the trace menu to track the active frame again.

To return to an earlier error after recovery, open the issue menu beside **Trace** and choose **Frame 02 · Orbit EXT #1**. Select **T+0.265 s** to rewind to the failure. Expand **Trace and span IDs** and select **Copy replay link** to share this point in the simulation. On narrow screens, **Trace** and **Map** move between the two panels.

## Inspect an export

Open [the pipeline diagram](http://127.0.0.1:8080/relay/exports.html#diagram=telemetry&theme=manual) or [the collector symbol](http://127.0.0.1:8080/relay/symbols.html#symbol=collector&theme=manual). The URL records your selection and theme. You can also link to a [symbol category](http://127.0.0.1:8080/relay/symbols.html#group=Pipelines). Filter by category and search by ID, name or keyword. Try `k8s`, `DLQ` or `OTLP`. Search text stays local. Without JavaScript, the symbol grid opens individual mission control SVGs and the diagram page lists both themes.

## Build and test

`npm run build:pages` replaces `dist/pages` with the browser modules, HTML, styles, standalone SVGs and the [agent skill](../packages/cli) archive. The build runs the bundled CLI on the [checkout project](../packages/cli/skill/assets/checkout.relay.json) to generate `checkout.html`. The footer links to `relay-skill.zip` at the site root. Make changes to the source templates or example definitions. Keep generated files out of Git.

Run `npx playwright-core install chromium` or set `CHROMIUM_PATH` to a Chromium executable. Run `npm run test:pages` to rebuild and test the artifact. The tests cover the symbol library, navigation, drill-down, replay, mobile layouts, image downloads, Markdown and access without JavaScript.

## Publish from main

The [Relay showcase workflow](../.github/workflows/pages.yml) runs checks on pull requests. Publication requires a manual run from `main`.

1. In the repository's [Pages settings](https://github.com/asabla/relay/settings/pages), set **Build and deployment** → **Source** to **GitHub Actions**.
2. After the changes reach `main`, open [Actions → Relay showcase](https://github.com/asabla/relay/actions/workflows/pages.yml). Select **Run workflow**, choose `main` and run it.
3. Open the URL in the deployment result. The expected project URL is [asabla.github.io/relay/](https://asabla.github.io/relay/).

Only the deploy job gets Pages write and identity token permissions. The build uploads `dist/pages` directly as the Pages artifact. There is no publishing branch. See [GitHub's Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
