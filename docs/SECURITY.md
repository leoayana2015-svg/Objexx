# Security Notes

## Current risk level

Objexx is a local prototype, not a secure public service. Its development API and local data design are intentionally excluded from public deployment use.

## Rules for contributors

- Never use real passwords in local testing.
- Never commit credentials, `.env` files, local account data, or browser storage exports.
- Do not expose the Vite development server to the public internet.
- Do not copy local test accounts, messages, comments, profiles, or logs into issues, pull requests, or handoffs.

## Before a public launch

Replace the prototype account system with a production-grade authentication approach, password hashing or an identity provider, authorization rules, protected storage, rate limiting, monitoring, and a privacy review. This is a redesign, not a small patch.
