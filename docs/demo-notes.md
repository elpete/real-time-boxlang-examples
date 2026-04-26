# Demo Notes

These notes support the Into the Box 2026 demo flow. The goal is to teach the communication shape first, then point at the BoxLang and ColdBox code that makes it concrete.

## What Each Demo Proves

### HTTP Streaming

Proves that a normal HTTP response can send useful data before the whole response is complete.

In this app, `/api/audit/export` streams 50,000 seeded audit rows as NDJSON. The producer uses keyset pagination, writes one JSON object per line, and flushes periodically so the browser and BoxLang importer can process rows as they arrive.

The browser page proves `fetch()` plus `ReadableStream` can consume partial chunks safely. The BoxLang importer proves backend code can consume a streaming HTTP response incrementally.

### Server-Sent Events

Proves that one-way server events are easier when the wire format already has event names, ids, retry hints, and browser reconnect behavior.

In this app, `/api/jobs/:id/events` simulates a long-running job and emits `started`, `progress`, `warning`, and `complete` events. The browser page uses `EventSource`; the BoxLang consumer uses HTTP SSE mode.

This is not bulk data streaming. It is structured event delivery.

### WebSockets With SocketBox

Proves that WebSockets are the right fit when the browser and server both need to send messages over one long-lived connection.

In this app, `/ws` handles the SocketBox connection. The notification buttons show server-to-browser broadcasts, and the chat panel shows browser-to-server messages plus room-scoped broadcasts back to connected clients.

The room chat is intentionally in-memory and small so the protocol is easy to explain live.

## When To Use HTTP Streaming

Use HTTP Streaming when the main thing is the response body.

Good fits:

- Large exports
- CSV, NDJSON, or log streams
- Progressive downloads
- AI token-style responses
- Backend-to-backend stream processing

Reach for it when the client asked for a resource and the server can start returning the resource before it is fully generated.

Avoid it when the data is better described as named events, when reconnect behavior matters, or when the browser needs to send messages back over the same connection.

## When To Use SSE

Use SSE when the server needs to push named, one-way updates to a client.

Good fits:

- Job progress
- Status feeds
- Notifications
- Dashboard updates
- Long-running task milestones

SSE gives you a small event protocol without inventing one: `event`, `data`, `id`, and `retry`. Browser `EventSource` also gives you reconnect behavior.

Avoid it for bulk exports, binary-ish payloads, high-volume row streaming, or two-way interaction.

## When To Use WebSockets

Use WebSockets when communication is truly interactive or bidirectional.

Good fits:

- Chat rooms
- Collaboration
- Presence
- Live admin tools
- User or room scoped notifications when a socket is already open

SocketBox handles the WebSocket transport. Your app still owns the message protocol, room rules, validation, authorization, and persistence decisions.

Avoid WebSockets when the problem is just a large response body or simple one-way progress. They are powerful, but they add lifecycle and state management.

## When To Use Another Tool

Use a queue, database, scheduler, or event bus when the system needs durability or background coordination, not just live delivery.

Good fits for a queue:

- Work must continue after the browser disconnects
- Messages must be retried
- Processing should be load-balanced across workers
- A slow consumer should not hold an HTTP request open
- The result must be auditable later

Good fits for a database:

- Chat history must survive restarts
- Notifications need read/unread state
- Job progress must be queryable after completion

The practical rule: realtime transports deliver live updates; queues and storage preserve work.

## Suggested Live Demo Order

1. Start on the home page and frame the shared story: export audits, run imports, show progress, notify users, chat in an admin room.
2. Open `/streaming-demo`. Start with a short export using a visible delay. Point out the row count and latest rows updating before the request completes.
3. Show `/api/audit/export` with `curl -N` to make it obvious this is plain HTTP plus NDJSON.
4. Call `/api/audit/import` to show BoxLang consuming the stream server-side.
5. Open `/sse-demo`. Start a job and point out named events, progress, warnings, completion, and reconnect mode.
6. Call `/api/jobs/demo-import/consume-events` to show BoxLang consuming parsed SSE events.
7. Open `/socket-demo`. Connect, trigger notifications, then open a second tab and join both tabs to the same room.
8. Send a chat message from one tab and show it arrive in the other.
9. End with the decision tree: body stream, one-way events, two-way interaction, durable work.

## Gotchas To Mention On Stage

- Streaming chunks can split in awkward places. NDJSON consumers must buffer partial lines until a newline arrives.
- `OFFSET` pagination gets expensive and unstable for large exports. The audit export uses keyset pagination instead.
- Flushing helps demos, but intermediaries can buffer responses. Some proxies need buffering disabled.
- SSE is not the same thing as raw streaming. It has a frame format and browser reconnect semantics.
- SSE reconnect is useful, but your event ids only matter if the server can resume or replay intelligently.
- WebSockets do not remove the need for an application protocol. This demo uses tiny JSON messages with `type` fields.
- WebSocket room membership in this app is in memory. That is fine for a local demo, not for multi-node production without shared state or SocketBox clustering decisions.
- Realtime delivery is not durable delivery. If users must not miss an update, persist it or put work through a queue.
- Keep the terminal examples short on stage. Use low `maxRows`, visible `delayMs`, and two browser tabs for the best signal.
