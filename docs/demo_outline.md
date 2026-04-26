# BoxLang Streaming Demo Outline

## Purpose

This repository supports an **Into the Box 2026** presentation covering real-time and streaming communication patterns in **BoxLang + ColdBox**.

The goal is to teach **when to use HTTP Streaming, SSE, and WebSockets**, not just how to code them.

All demos should be runnable locally and presentation-friendly.

---

# Core Demo Theme

Use one shared business scenario across all examples.

## Audit / Import Dashboard

A system that can:

- Export large audit log datasets
- Run long background imports
- Show progress updates
- Notify users of completed jobs
- Support a live admin chat room

This lets each transport solve a real problem.

---

# Technologies Covered

1. HTTP Streaming
2. Server-Sent Events (SSE)
3. WebSockets using SocketBox

---

# Demo Sections

---

# 1. HTTP Streaming

## 1.1 BoxLang Producer Side

### Example

Endpoint streams audit log rows as **NDJSON**.

```text
GET /api/audit/export
```

### Demo Behavior

- Stream rows in chunks
- Flush periodically
- Show progressive output

### Teaching Goal

HTTP responses do not need to be fully buffered before sending.

### Use It When

- Large exports
- CSV / NDJSON / logs
- AI token-style responses
- Progressive downloads

### Reach for Another Tool When

- Need reconnecting event stream → SSE
- Need two-way communication → WebSockets

---

## 1.2 BoxLang Client Side

### Example

BoxLang consumes a streaming endpoint using HTTP callbacks.

```text
GET remote NDJSON stream
```

### Demo Behavior

- Process rows as chunks arrive
- Transform data
- Count rows live

### Use It When

- Backend integrations
- Proxying large streams
- ETL pipelines

### Reach for Another Tool When

- Source is SSE → use SSE client
- Need async jobs → queue

---

## 1.3 JavaScript Client Side

### Example

Browser uses `fetch()` + `ReadableStream`.

### Demo Behavior

- Append rows to page live
- Show progress count

### Use It When

- Browser needs progressive rendering
- Lower-level streaming control

### Reach for Another Tool When

- Simple event updates → SSE
- Two-way interaction → WebSockets

---

# 2. Server-Sent Events (SSE)

## 2.1 BoxLang Producer Side

### Example

```text
GET /api/jobs/:id/events
```

### Events

- started
- progress
- warning
- complete

### Demo Behavior

Live progress bar updates.

### Use It When

- One-way server updates
- Job progress
- Notifications
- Status feeds

### Reach for Another Tool When

- Bulk data stream → HTTP Streaming
- Two-way messaging → WebSockets

---

## 2.2 BoxLang Consumer Side

### Example

BoxLang connects to another SSE source.

### Demo Behavior

- Listen to events
- React to progress
- Forward notifications

### Use It When

- Integrating with external event feeds
- AI/provider streaming APIs

### Reach for Another Tool When

- Raw chunked data → HTTP Streaming

---

## 2.3 JavaScript Consumer Side

### Example

Browser uses `EventSource`.

### Demo Behavior

- Auto reconnect
- Live progress updates

### Use It When

- Browser dashboards
- Notifications
- Job progress

### Reach for Another Tool When

- Need to send messages back → WebSockets

---

# 3. WebSockets with SocketBox

## 3.1 BoxLang Producer Side (Notifications)

### Example

Broadcast:

- Import complete
- Export ready
- Warning detected

### Use It When

- Instant notifications
- Existing socket connection
- User channels / rooms

### Reach for Another Tool When

- One-way only simple updates → SSE

---

## 3.2 JavaScript Consumer Side (Notifications)

### Example

Browser receives notifications.

### Demo Behavior

- Toast messages
- Live badges
- Alert center

---

## 3.3 BoxLang Producer Side (Chat Room)

### Example

Admin room chat.

### Features

- Join room
- Send message
- Broadcast to room

### Use It When

- Realtime collaboration
- Presence
- Interactive systems

---

## 3.4 JavaScript Consumer Side (Chat Room)

### Example

Browser sends + receives chat messages.

### Demo Behavior

- Multi-user room
- Instant message updates

---

# Final Comparison Section

## Decision Tree

```text
Large response body?
→ HTTP Streaming

One-way server push?
→ SSE

Two-way realtime messaging?
→ WebSockets

Need durability/offline/retries?
→ Queue + Database
```

---

## Comparison Table

| Feature | HTTP Streaming | SSE | WebSockets |
|---|---|---|---|
| Direction | Response stream | Server → Client | Two-way |
| Browser API | `fetch()` streams | `EventSource` | `WebSocket` |
| Best For | Large data | Progress/events | Chat/live apps |
| Auto Reconnect | No | Yes | Manual |
| Complexity | Medium | Low | Higher |

---

# Repo Deliverables

## ColdBox App

Create a runnable demo application with routes for:

```text
/api/audit/export
/api/audit/import
/api/jobs/:id/events
/ws
```

## Frontend Pages

```text
/streaming-demo
/sse-demo
/socket-demo
```

## Supporting Files

- Seed data generator
- README
- Run instructions
- Demo notes

---

# Presentation Goals

Audience should leave understanding:

1. These tools solve different communication shapes.
2. Simpler tools are often better.
3. BoxLang + ColdBox can handle all three patterns cleanly.

---

# Guiding Principle

> Use the simplest transport that matches the problem.
