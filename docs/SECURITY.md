# Security Notes

## Current risk level

Objexx is a local prototype, not a secure public service. Its development API and local data design are intentionally excluded from public deployment use.

## Rules for contributors

- Never use real passwords in local testing.
- Never commit credentials, `.env` files, local account data, or browser storage exports.
- Do not expose the Vite development server to the public internet.
- For invite-only remote testing, use only the private-preview build and loopback server described in `docs/PRIVATE_PREVIEW.md`. Never forward ports 5173 or 8080.
- Do not copy local test accounts, messages, comments, profiles, or logs into issues, pull requests, or handoffs.

## Before a public launch

Replace the prototype account system with a production-grade authentication approach, password hashing or an identity provider, authorization rules, protected storage, rate limiting, monitoring, and a privacy review. This is a redesign, not a small patch.

The private-preview access gate is not that redesign. It removes the account API and social features, excludes unapproved assets, and limits access to trusted testers behind HTTPS. A public account service still requires the full redesign above.
