# Module 04: Notification Service

Purpose: Dispatch real‑time alerts to users via WebSocket and push.
Features: Topic subscriptions, priority queues, dead‑letter handling.
Inputs: Event payload, recipient list.
Outputs: Delivery confirmation, metrics.
Dependencies: Socket.io, BullMQ, Redis.
Design decisions: Horizontal scaling, message ordering, graceful shutdown.