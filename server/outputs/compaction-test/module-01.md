# Module 01: User Authentication

Purpose: Securely verify user identity for access control.
Features: OAuth2 flow, JWT tokens, password hashing.
Inputs: Credentials, OAuth provider callbacks.
Outputs: Auth tokens, session data.
Dependencies: Express, Passport.js, bcrypt.
Design decisions: Stateless tokens, refresh tokens stored in DB, rate limiting.