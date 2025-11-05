## Overview

This project spins up a ChatGPT-style web client with a Next.js frontend and an API Route proxying requests to the OpenAI Responses API (`gpt-4o-mini`). The interface supports persistent conversation history, quick keyboard submission, and clear loading/error states.

## Prerequisites

- Node.js 18.18+ or 20+
- An OpenAI API key with access to the Responses API

## 1. Create an OpenAI API Key

1. Sign in (or create an account) at [https://platform.openai.com/](https://platform.openai.com/).
2. Navigate to **API Keys** → **Create new secret key**.
3. Copy the key and store it securely. You will not be able to view it again from the dashboard.

> Newly created accounts may need to set up billing or add credits before API calls are enabled.

## 2. Configure Environment Variables

Create a local environment file and add your key:

```bash
cp .env.example .env.local # if the file exists, otherwise create it manually
```

```bash
echo "OPENAI_API_KEY=sk-your-key-here" >> .env.local
```

The application reads `OPENAI_API_KEY` on the server side and never exposes it to the browser.

## 3. Install Dependencies

```bash
npm install
```

## 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to join the conversation. Press `Enter` to send a message, or `Shift+Enter` for a new line.

## Production Builds

```bash
npm run build
npm run start
```

## Notes

- The API route lives at `app/api/chat/route.ts` and proxies requests to OpenAI.
- Update the `model` field in that file if you prefer a different capability/price point.
- Rate limits, usage, and costs are determined by your OpenAI account configuration.
