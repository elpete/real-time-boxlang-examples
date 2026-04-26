# AGENTS.md

This repo is a ColdBox + BoxLang demo app for an Into the Box 2026 talk.

## Goal

Build a runnable example app demonstrating:

- HTTP Streaming
- Server-Sent Events
- WebSockets with SocketBox

Each demo should include:
- BoxLang/ColdBox producer-side example
- BoxLang consumer-side example where relevant
- JavaScript browser consumer example where relevant
- short “when to use it” notes
- short “when to use another tool” notes

## Constraints

- Prefer simple, readable demo code over production abstraction.
- Avoid SSE for the HTTP streaming example.
- Use NDJSON for raw HTTP streaming examples.
- Use SSE for one-way named events/progress.
- Use WebSockets/SocketBox for chat and room-style interaction.
- Make demos reliable offline.
- Include seed/demo data.
- Include clear README instructions.
- Keep examples small enough to teach live.