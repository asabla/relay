export const examples = {
  routing: [
    {
      title: "Route satellite telemetry",
      prompt:
        "Use $relay to draw the signal paths in the routing example. Show where frames are encrypted, compressed and retried. Return an SVG, an offline map and the editable project.",
      hint: "Select the lock between the ground station and the decoder, then choose Inspect.",
    },
    {
      title: "Isolate the downlink",
      prompt:
        "Make a smaller figure for the station manual. Keep the downlink, decoder, console and archive. Remove test traffic, alerts and replication. Export all three files again.",
      hint: "Select the vertical path into the archive, then choose Inspect to see the compression step.",
    },
  ],
  checkout: [
    {
      title: "Map a checkout request",
      prompt:
        "Use $relay to draw the bundled checkout example. Let readers open the order service to see its internal steps. Return an SVG, an offline map and the editable project.",
      hint: "Select Order service and choose Explore inside to follow a request from the API to the outbox.",
    },
    {
      title: "Show retries and events",
      prompt:
        "Show two retries on the gRPC call. Label the SQL link “Orders” and show “Order placed” as a Kafka event. Keep the detail view and export all three files again.",
      hint: "Select the retry symbol on the gRPC link, then choose Inspect to check the retry count.",
    },
  ],
  distribution: [
    {
      title: "Trace event delivery",
      prompt:
        "Use $relay to map the bundled distribution example. Show the return channel and the subscribers that receive each frame. Return an SVG, an offline map and the editable project.",
      hint: "Select the link to the frame archive, then choose Inspect to find the retry log. The data is simulated.",
    },
    {
      title: "Revise the archive policy",
      prompt:
        "Remove the alert engine and retain frames for 90 days. Keep the console and archive on a shared event path. Export all three files again.",
      hint: "Compare the 90-day archive policy with the one-second console refresh.",
    },
  ],
  traces: [
    {
      title: "Trace a failed payment",
      prompt:
        "Use $relay to map services in traces.json with symbols for their roles. Show only calls with a parent span in the same trace. Return an SVG, offline HTML and the project.",
      hint: "Select the link from checkout to payments. The sample contains a failed call and a successful retry.",
    },
    {
      title: "Explain the retry",
      prompt:
        "Use the span IDs, status and durations to annotate the two payment attempts. Mark the retry and keep the original service IDs. Export the three files again.",
      hint: "Select the retry symbol and choose Inspect to see the two response times.",
    },
  ],
  compose: [
    {
      title: "Map a Compose stack",
      prompt:
        "Use $relay to map the services in compose.json. Show declared dependencies only. Return an SVG, offline HTML and an editable project.",
      hint: "Follow the API dependencies. The Compose file gives startup order but no network protocols.",
    },
    {
      title: "Identify the data stores",
      prompt:
        "Use the image names to identify PostgreSQL and Redis. Give them database and cache symbols. Keep the dependency labels and export all three files again.",
      hint: "Select the cache and inspect its upstream dependencies.",
    },
  ],
  packages: [
    {
      title: "Map a repository",
      prompt:
        "Use $relay to inspect the package manifests in the sample repository. Show local npm dependencies with package symbols. Return an SVG, offline HTML and the project.",
      hint: "Select the orders package. The links show declared package dependencies only.",
    },
    {
      title: "Review a dependency change",
      prompt:
        "Apply the change in orders.patch to the sample. Update the diagram to reflect the new dependency. Keep the IDs stable and export all three files again.",
      hint: "Select the new link from orders to audit. Compare it with the original project.",
    },
  ],
}
