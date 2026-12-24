# ResolveAI: Intelligent Customer Support Agent

Classifies complaints, detects priority and sentiment, recommends a solution, drafts a reply,
auto-escalates critical tickets and shows history and analytics.

## Run (Node 18+)
    npm install
    cp .env.example .env   # optional: add GEMINI_API_KEY and MONGODB_URI
    npm start              # http://localhost:3000

## Stack
React, Node.js, Express, MongoDB, Gemini API (keyword-rule fallback)

## API
- `GET /api/tickets`
- `POST /api/tickets` `{ customer, message }`
- `PATCH /api/tickets/:id` `{ status }`
- `GET /api/analytics`

## Demo complaints
- "Someone hacked my account and made an unauthorized payment!" (escalates)
- "My order has not arrived and I need it urgently."

## Limits
No login or rate limiting: add both before deploying publicly. Complaint text is sent to Google when a key is set.
