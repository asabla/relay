# Relay showcase

Run these commands from the repository root with Node.js 24.

```sh
npm ci
npm run preview:pages
```

Open [the showcase](http://127.0.0.1:8080/relay/). The preview serves only the generated site. The six views use relative URLs so the same files work at the project path on GitHub Pages. The simulator generates its data locally. Use `npm run demo:otel` separately to test an OpenTelemetry sender.

## Try the skill

The first page shows the [satellite telemetry example](http://127.0.0.1:8080/relay/#distribution). Select **Follow-up** to remove the alert subscription and change the archive retention period. Select **Prompt** to restore the original diagram. Use the example menu to switch projects. Each version has its own URL, editable JSON project, standalone SVG and offline HTML map.

Select **Offline HTML** to save an interactive map. Open the file in a browser with no network connection. The map starts in Manual with connection notes visible when available. The theme button switches to Mission control. An explicit theme in a shared link or a saved reader preference takes precedence.

Choose **Get the skill** in the footer for [installation instructions](../packages/cli/README.md#install-in-a-harness). Copy the prompt into an agent that has the skill installed. The site does not send prompts to an agent. The three bundled projects work without an input download.

| Source | What to try | What the input establishes |
| --- | --- | --- |
| [OTLP traces](http://127.0.0.1:8080/relay/#traces) | Save `traces.json`. Choose **Replay in Lab** to inspect the two payment spans. | Parent span IDs connect the services. The synthetic trace has status codes and durations but no logs. |
| [Compose](http://127.0.0.1:8080/relay/#compose) | Save `compose.json`. Identify Redis and PostgreSQL from their image names. | The dependencies specify startup order. They do not establish which protocols the services use. |
| [Repository](http://127.0.0.1:8080/relay/#packages) | Extract `packages.zip` in a new directory. Compare the manifests before and after the patch. | The new npm dependency connects orders to audit. The manifests cannot establish runtime calls. |

## Follow the same project across views

Open the [routing follow-up](http://127.0.0.1:8080/relay/#routing/edit). Choose **Explore map**. Choose **Show connection** to locate the path into the archive. Select another path to see its endpoints. Use **Tools** to switch layers, search the map or open the inspector. Press **/** with the map focused to search. **Expand map** hides the page header and increases the drawing area. Press Escape to return.

The **System map**, **Lab** and **SVG exports** links keep the selected example and revision. The **Skill demo** link returns to the prompt that produced it. Local edits stay in the Lab. Use **Save project** to keep a copy or export the edited diagram from **Tools** → **Map tools**.

## Edit a connection

Choose **Edit in Lab** from the routing example. Select **Edit**, then **Connections**. Select the connection from RX to DEC. Change **Step** to **transform**, set **Note** to `Convert format`, then choose **Apply**. Use **Undo** to restore the previous project. To keep the change, choose **Project** and **Save project**.

## Replay a local recording

Open [Flight lab](http://127.0.0.1:8080/relay/lab.html). Select a component. Open **Edit**, change its label or zone and choose **Apply**. Use **Undo** to reverse the edit. Open **Project** and choose **Save project** to keep the source. Select **Tools**, then **Map tools** to save an SVG. If the view has component descriptions, select **Include notes** to print them. Follow the [recording example](../docs/exploration.md#explore-a-recorded-request) to load data from the SDK.

## Follow a frame

Choose **Play** on the [system map](http://127.0.0.1:8080/relay/map.html). Choose **Inspect** to show the readings and log. Each segment above a stage represents one connection. The taller orange segment marks the current step. The counter shows the step number and the source and destination IDs. Select **Decode** to pause at the first worker, then use **Step** to compare the two workers. **Slow decode** moves the latency reading past the limit marker. Select **Gateway** or **Decoder**, then **Print settings** to export that service diagram.

## Compare retries

Open [Simulation](http://127.0.0.1:8080/relay/simulation.html) and choose **Trace waterfall**. Select **Orbit EXT #1**. The clock stops and frame 02 stays selected. Compare the retry delays for **Orbit EXT #1** and **Orbit EXT #2**. Select **Complete** to see the third call succeed. On a phone, use the event menu beside **Step**. Choose **Follow** in the trace menu to track the active frame again.

To return to an earlier error after recovery, open the issue menu beside **Trace** and choose **Frame 02 · Orbit EXT #1**. Select **T+0.265 s** to rewind to the failure. Expand **Trace and span IDs** and select **Copy replay link** to share this point in the simulation. On narrow screens, **Trace** and **Map** move between the two panels.

## Inspect an export

Open [the pipeline diagram](http://127.0.0.1:8080/relay/exports.html#diagram=telemetry&theme=manual) or [the collector symbol](http://127.0.0.1:8080/relay/symbols.html#symbol=collector&theme=manual). Choose **Original** for the two screen themes. **README** selects a 960 px minimal figure. **Manual** selects a 1440 px manual figure. **Runbook** selects a 1120 px monochrome figure. For a project with two revisions, use **View follow-up** or **View original** to compare them at the same width. Set a width in pixels to choose a print profile. The URL records your selection. The preview, download and Markdown link use the same SVG.

## Find a symbol

In the symbol index, select **TypeScript** or **JSON** before copying the property. You can also link to a [symbol category](http://127.0.0.1:8080/relay/symbols.html#group=Pipelines). Filter by category and search by ID, name or keyword. Try `k8s`, `DLQ` or `OTLP`. Search text stays local. Without JavaScript, the symbol grid opens individual manual SVGs and the diagram page lists both themes.

## Build and test

`npm run build:pages` replaces `dist/pages` with the browser modules, HTML, styles, standalone SVGs and the [agent skill](../packages/cli) archive. The build runs the packaged CLI against the sample sources, validates all revisions and reviews each diagram at its export width. Edit the prompts in [examples.mjs](examples.mjs) and the corresponding project changes in [generate.mjs](generate.mjs). Make changes to the source templates or example definitions. Keep generated files out of Git.

Run `npx playwright-core install chromium` or set `CHROMIUM_PATH` to a Chromium executable. Run `npm run test:pages` to rebuild and test the artifact. The tests open all 12 offline maps without a network connection and compare the notes in each SVG with the project. They also cover the symbol library, navigation, drill-down, replay, mobile layouts, image downloads, Markdown and access without JavaScript.

## Publish from main

The [Relay showcase workflow](../.github/workflows/pages.yml) runs checks on pull requests. A push to `main` publishes the same artifact that passed the checks.

1. In the repository's [Pages settings](https://github.com/asabla/relay/settings/pages), set **Build and deployment** → **Source** to **GitHub Actions**.
2. To publish again without a new commit, open [Actions → Relay showcase](https://github.com/asabla/relay/actions/workflows/pages.yml). Select **Run workflow**, choose `main` and run it.
3. Open the URL in the deployment result. The expected project URL is [asabla.github.io/relay/](https://asabla.github.io/relay/).

Only the deploy job gets Pages write and identity token permissions. The build uploads `dist/pages` directly as the Pages artifact. There is no publishing branch. See [GitHub's Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
