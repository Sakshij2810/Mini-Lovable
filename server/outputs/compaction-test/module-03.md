# Module 03: Email Service

Purpose: Send transactional emails reliably.
Features: SMTP, templating, retry logic.
Inputs: Recipient, subject, body.
Outputs: Delivery status, logs.
Dependencies: Nodemailer, Handlebars.
Design decisions: Exponential back‑off, bounce handling, DKIM signing.