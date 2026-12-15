# Interactive examples

Use Node.js 24 and run `npm ci` in the Relay repository. Run the commands below from that directory. The demos use port 8080. Stop the previous server with Ctrl+C before starting another.

- [Navigate the system map](#explore-the-network)
- [Replay a distributed system](#replay-a-distributed-system)
- [Follow an OpenTelemetry request](#follow-an-opentelemetry-request)
- [Export the ground station](#render-the-ground-station)

## Explore the network

Run `npm run demo` and open [the local ground station](http://127.0.0.1:8080/). This demo opens a service on a single click. To inspect it in place, hold Shift while clicking. In an [HTML export](exploration.md#navigate-an-offline-export), a single click selects the service and its round arrow opens it.

1. Select **Slow decode**. Decoder latency increases from 38 ms to 482 ms. The queue on the gRPC connection grows.
2. Click **Decoder** on the map. The view zooms into the service. Compare the workers and read the span and log for Worker B.
3. Select **Ground station network** above the diagram to go back. Open **Gateway** to inspect the external Policy API.
4. Select **Play** to follow 12 steps through the network, Gateway and Decoder. The route repeats until you select **Pause**. Select **Step** to advance one connection. If you open a service manually, playback stays inside that service. Select **Pause feed** to see stale readings after five seconds.
5. Use **Find component or link** to inspect a service without opening it. On a narrow screen, **Fit** shows the entire diagram. Select **Fit** again to restore the previous scale.
6. The **Decoder** tab opens the same service on its own. **Manual** hides telemetry.

The [browser example](../packages/renderer/examples/interactive.mjs) runs locally. To run its Chromium tests, set `CHROMIUM_PATH` to an installed executable or run `npx playwright-core install chromium`. Then run `npm run test:browser`.

## Replay a distributed system

Run `npm run demo` and select **Simulation**, or open [the local simulator](http://127.0.0.1:8080/simulation). The browser generates OTLP JSON for 18 image frames per cycle. No receiver or external service is required.

1. **API outage** opens during a retry delay. Select **Orbit EXT #1** in the trace to pause playback and pin frame 02. The log shows a 220 ms retry delay. Select **Orbit EXT #2** to see the 440 ms delay. Use **Parent · Resolver** to inspect the caller. Expand **Trace and span IDs** to see the identifiers.
2. Select **Play** to watch the retries and recovery. Each cycle starts again automatically. Use **Pause** to hold the current time. Use **Step** to advance to the next start or completion. Select a speed from 0.05× to 1×.
3. Select **Slow worker** and open **Processor**. Compare the two workers. The merger must wait for both tiles.
4. Select **Traffic burst** to see the queue grow while all external services stay available. Compare it with **Cascade**, where a burst coincides with failed orbit requests and a slow tile.
5. Select **Nominal** for a healthy cycle. Select an event or drag the slider to pause at a specific point. On a phone, use the event menu beside **Step**.

A pinned trace stays on its frame while the clock runs. Select **Follow** to track new work. Each new cycle clears the pin and starts at the first completed frame.

To investigate a failure after recovery, select **Complete**. Open the issue menu beside **Trace**. Choose **Frame 02 · Orbit EXT #1**. The map shows the latest measurement and the trace shows the first failed call. Select **T+0.265 s** in the span details to see the map at the time of the error. The issue menu only lists errors and delays observed up to the replay time. It disappears when there are none.

Expand **Trace and span IDs** and select **Copy replay link**. The link opens the simulator paused with the same scenario, time and span. It contains only the scenario name, the time offset in milliseconds and the simulated span ID. If clipboard access is unavailable, copy the selected address. Links from the local demo require a running local server.

A dashed outline marks work in progress. Durations show elapsed time during a call and the last duration after completion. **EXT** marks external dependencies. The status code comes from the caller.

## Follow an OpenTelemetry request

Run `npm run demo:otel` instead of `npm run demo`. Open [the local OTLP view](http://127.0.0.1:8080/otel). In a second terminal, run the following command.

```sh
npm run send:otel -- --slow
```

The OpenTelemetry SDK measures a simulated request through the gateway and decoder. Select the trace ID under **Inspect request** and click **Decoder**. Check Worker B’s span and retry log. Run `npm run send:otel` to send a normal request. The map shows the latest durations while the inspector stays on the selected trace. Select **Latest trace** to follow new requests.

The local receiver keeps up to 60 seconds of data in memory. Gauges become stale after 30 seconds. Only the instrumented operations show values. The [adapter guide](../packages/otlp) describes the supported JSON exports and how to map a different service.

## Render the ground station

Build the workspace and render both themes.

```sh
npm run build
node packages/renderer/examples/ground-station.mjs
```

Open `ground-station-mission-control.svg` and `ground-station-manual.svg` in a browser. Both use the same [diagram definition](../packages/renderer/examples/station.mjs). You can also embed them in documentation without running JavaScript.
