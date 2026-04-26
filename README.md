# Real-Time BoxLang Examples

A runnable ColdBox + BoxLang demo app for an Into the Box 2026 talk about choosing the right real-time communication shape:

- HTTP Streaming for large response bodies and progressive NDJSON output
- Server-Sent Events for one-way named progress events
- WebSockets with SocketBox for one-way notifications and room-based chat

This app is intentionally small and presentation-friendly. The HTTP Streaming producer, BoxLang consumer, browser consumer, SSE producer, JavaScript SSE consumer, BoxLang SSE consumer, SocketBox notification demo, and SocketBox room chat demo are implemented.

## Requirements

- CommandBox 6+
- BoxLang 1.12+
- Java 21, handled automatically by CommandBox if your local setup supports managed JVMs

`server.json` pins the BoxLang server engine and managed Java package so `box server start` can run without checking for latest versions once dependencies and the engine are installed locally.

## Local Setup

From the repository root:

```bash
box install
box server start
```

Open:

```text
http://localhost:8080
```

Useful commands:

```bash
box server stop
box testbox run
```

## Concise Demo Walkthrough

1. Open `http://127.0.0.1:8080` and introduce the shared audit/import dashboard story.
2. Open `/streaming-demo`, click **Start**, and show audit rows arriving from `/api/audit/export` before the request finishes.
3. Run `curl -N "http://127.0.0.1:8080/api/audit/export?maxRows=20&flushEvery=5&delayMs=300"` to show raw NDJSON streaming.
4. Run `curl "http://127.0.0.1:8080/api/audit/import?maxRows=20&flushEvery=5&delayMs=100&progressEvery=5"` to show BoxLang consuming the stream.
5. Open `/sse-demo`, click **Start**, and show named job events updating the progress UI.
6. Run `curl "http://127.0.0.1:8080/api/jobs/demo-import/consume-events?steps=6&delayMs=100"` to show BoxLang consuming SSE.
7. Open `/socket-demo`, click **Connect**, trigger a fake notification, then open a second tab and join both tabs to the same chat room.
8. Send a chat message between tabs and close with the rule of thumb: HTTP Streaming for response bodies, SSE for one-way events, WebSockets for bidirectional interaction, queues/storage for durable work.

Speaker notes live in [docs/demo-notes.md](docs/demo-notes.md).

## Routes

Pages:

```text
/
/streaming-demo
/sse-demo
/socket-demo
```

Demo endpoints:

```text
/api/audit/export
/api/audit/import
/api/jobs/:id/events
/api/jobs/:id/consume-events
/api/socket/notifications/:kind
/ws
```

`/ws` is the SocketBox WebSocket endpoint for notifications and room chat. The other listed endpoints are regular HTTP endpoints.

## HTTP Streaming Producer

Stream seeded audit rows as newline-delimited JSON:

```bash
curl -N "http://127.0.0.1:8080/api/audit/export"
```

The endpoint uses keyset pagination over 50,000 deterministic demo rows. It emits one JSON object per line with `Content-Type: application/x-ndjson; charset=utf-8`.

Useful query parameters:

```text
batchSize=500    Rows fetched per keyset page. Range: 1-5000.
flushEvery=250   Rows written before flushing the response. Range: 1-5000.
delayMs=0        Optional delay after each periodic flush. Range: 0-2000.
maxRows=50000    Cap the number of rows streamed for shorter demos.
afterId=0        Start after this audit row id.
```

Demo-friendly examples:

```bash
curl -N "http://127.0.0.1:8080/api/audit/export?maxRows=20&flushEvery=5&delayMs=300"
curl -N "http://127.0.0.1:8080/api/audit/export?afterId=10000&maxRows=10"
```

## HTTP Streaming Browser Demo

Start the app and open the streaming page:

```bash
box server start
```

```text
http://127.0.0.1:8080/streaming-demo
```

Click **Start** to stream `/api/audit/export` with `fetch()` and `ReadableStream`. The page keeps a safe NDJSON line buffer so JSON objects split across chunks are decoded only after the full line arrives.

## HTTP Streaming BoxLang Consumer

Call the importer endpoint to have BoxLang consume the streaming export endpoint with HTTP streaming callbacks:

```bash
curl "http://127.0.0.1:8080/api/audit/import?maxRows=20&flushEvery=5&delayMs=100&progressEvery=5"
```

The importer reads `/api/audit/export` incrementally, keeps an NDJSON buffer for partial chunks, logs progress to the server console, and returns summary JSON:

```json
{
  "processed": 20,
  "elapsedMs": 430,
  "elapsedSeconds": 0.43,
  "firstRow": { "id": 1 },
  "lastRow": { "id": 20 },
  "progressEvery": 5
}
```

Useful query parameters:

```text
maxRows=1000       Rows to import from the export stream. Range: 1-50000.
batchSize=500      Rows fetched per producer keyset page. Range: 1-5000.
flushEvery=100     Rows written by the producer before flushing. Range: 1-5000.
delayMs=0          Optional producer delay after each periodic flush. Range: 0-2000.
progressEvery=1000 Rows between importer progress logs. Range: 1-50000.
```

## SSE Producer

Stream fake long-running job updates as Server-Sent Events:

```bash
curl -N -H "Accept: text/event-stream" "http://127.0.0.1:8080/api/jobs/demo-import/events?steps=6&delayMs=500"
```

You can also open the URL directly in a browser to see the event stream arrive:

```text
http://127.0.0.1:8080/api/jobs/demo-import/events?steps=6&delayMs=500
```

The endpoint uses BoxLang's built-in `SSE()` producer. It emits valid SSE frames with `Content-Type: text/event-stream; charset=utf-8`. Events include `started`, `progress`, `warning`, and `complete`; frames include `id:` values, `event:` names, `data:` JSON payloads, and a `retry:` reconnect value.

Useful query parameters:

```text
steps=8      Number of simulated progress steps. Range: 3-20.
delayMs=500  Optional delay between events so streaming is visible. Range: 0-2000.
```

This is intentionally distinct from `/api/audit/export`: the audit export is raw HTTP streaming with NDJSON, while this endpoint uses the browser-native SSE event format for one-way named progress updates.

## SSE Browser Demo

Start the app and open the SSE page:

```bash
box server start
```

```text
http://127.0.0.1:8080/sse-demo
```

Click **Start** to connect with `EventSource` to `/api/jobs/:id/events`. The page listens for the named `started`, `progress`, `warning`, and `complete` events, updates the progress bar, records warnings, and shows completion state.

To demonstrate native browser reconnect behavior, enable **Reconnect demo** before starting. In that mode the page leaves the `EventSource` open after the server finishes a simulated job; when the connection closes, the browser reconnects using the server-provided retry value and starts another streamed run. Click **Stop** to close the connection.

## SSE BoxLang Consumer

Call the consumer endpoint to have BoxLang connect to the local SSE producer and parse the event stream:

```bash
curl "http://127.0.0.1:8080/api/jobs/demo-import/consume-events?steps=6&delayMs=100"
```

The consumer uses BoxLang's HTTP SSE mode, `http( url ).sse( true ).onChunk( ... )`, so BoxLang parses the SSE wire format before the callback runs. The callback receives parsed events with `event`, `data`, `id`, and `retry` fields plus the current `lastEventId`.

This differs from the raw HTTP streaming demo: NDJSON arrives as arbitrary text chunks and the application owns line buffering. SSE mode is frame-aware, so BoxLang handles the blank-line-delimited SSE frame parsing and the application can focus on event handling.

The response summarizes the job stream:

```json
{
  "processed": 9,
  "eventCounts": {
    "started": 1,
    "progress": 6,
    "warning": 1,
    "complete": 1
  },
  "progress": {
    "status": "complete",
    "percent": 100
  },
  "retryMs": 0,
  "lastEventId": "9",
  "complete": true
}
```

Note: BoxLang's SSE mode consumes `retry:` directives for reconnect behavior. In BoxLang 1.12, parsed callback events expose `event`, `data`, and `id`; the demo parser can handle `retry:` in raw SSE frames, but the native `.sse( true )` callback does not currently pass retry directives through as event structs.

Useful query parameters:

```text
steps=8      Number of simulated progress steps requested from the producer. Range: 3-20.
delayMs=0    Optional producer delay between events. Range: 0-2000.
```

## SocketBox Notification And Chat Demo

SocketBox is installed as a ColdBox module and CommandBox is configured to upgrade WebSocket requests at `/ws`:

```json
"websocket": {
  "enable": true,
  "uri": "/ws",
  "listener": "/WebSocket.bx"
}
```

Start the app and open the SocketBox page:

```bash
box install
box server start
```

```text
http://127.0.0.1:8080/socket-demo
```

Click **Connect** to open a browser WebSocket connection to `ws://127.0.0.1:8080/ws`. The page shows connection status, open/close counts, the initial connection message from `/public/WebSocket.bx`, a notification log, and a room chat panel.

Use the page buttons to ask the ColdBox producer to broadcast one of the fake notification messages:

```text
import-complete
export-ready
warning-detected
```

You can trigger the same broadcasts from another terminal while the browser is connected:

```bash
curl "http://127.0.0.1:8080/api/socket/notifications/import-complete"
curl "http://127.0.0.1:8080/api/socket/notifications/export-ready"
curl "http://127.0.0.1:8080/api/socket/notifications/warning-detected"
```

The API response includes the notification payload and the current SocketBox connection count. The connected browser receives the message over WebSockets and displays it in the notification log and as a small toast.

To demo room chat:

1. Open `/socket-demo` in two browser tabs.
2. Click **Connect** in both tabs.
3. Choose display names, use the same room name, and click **Join Room**.
4. Send a message from either tab.

The browser sends simple JSON messages over the socket:

```json
{ "type": "chat-join", "displayName": "Presenter", "room": "audit-room" }
{ "type": "chat-message", "message": "The export is ready." }
```

`/public/WebSocket.bx` tracks room membership in application memory for the demo and broadcasts `chat-message` payloads only to members of the same room. It also emits small `chat-presence` messages when someone joins or leaves. This keeps the example teachable and offline-friendly; it is not trying to be a production chat service.

## Demo Story

All sections use the same audit/import dashboard scenario:

- export large audit log datasets
- run long background imports
- show progress updates
- notify users when jobs complete
- support a live admin chat room

## Still To Implement

- Final comparison view or handout-friendly summary

## Notes

- Keep examples small enough to teach live.
- Prefer readable demo code over production abstraction.
- Avoid SSE in the HTTP streaming section.
- Use SSE for one-way named events and WebSockets for two-way room interaction.
- Keep the demos reliable offline.
