# wixzel-voice

The TypeScript and JavaScript client for [Wixzel Voice](https://voice.wixzel.com): AI agents that make and answer phone calls, on your own server.

> **1.0 works with Wixzel Voice 17 or later, installed on your own server.** Versions up to 0.13 were for the earlier hosted service, which has closed. See [Coming from 0.x](#coming-from-0x).

```bash
npm install wixzel-voice
```

Node 20.3 or newer. It has no dependencies.

## Place a call

```ts
import { WixzelVoice } from 'wixzel-voice';

const voice = new WixzelVoice({
  baseUrl: 'https://your-domain.com',
  apiKey: process.env.WIXZEL_API_KEY!,
});

const { data: agents } = await voice.agents.list({ search: 'Reception' });
const call = await voice.calls.create({ agentId: agents[0].id, to: '+14155550100', name: 'Sam' });

console.log(call.id, call.status);
```

Open **Developers** in your dashboard for the address and a key. Keep the key on your server: never put it in a web page or an app.

Calls reach real people and use your own carrier and provider accounts.

## What is there

| | |
| --- | --- |
| `voice.account` | Your plan, its limits and what is set up |
| `voice.agents`, `voice.voices` | Agents, their voices and their website widget |
| `voice.calls` | Place and end calls, read transcripts, download recordings |
| `voice.leads`, `voice.campaigns` | People to call, and calling many of them |
| `voice.appointments` | Bookings, opening hours and free slots |
| `voice.knowledgeBases`, `voice.tools`, `voice.connectedApps` | What agents know and can do |
| `voice.phoneNumbers`, `voice.sipTrunks` | Numbers and the carriers behind them |
| `voice.meetings`, `voice.whatsapp` | Zoom, Meet and Teams; WhatsApp messages and templates |
| `voice.webhook` | Events sent to your server |
| `voice.customers`, `voice.plans` | For the owner of the platform |

Every endpoint has a method, and your editor shows what each one takes and gives back. The [API reference](https://docs.voice.wixzel.com/api) has the details.

## Lists

Await a list for one page, or loop over it for everything:

```ts
const page = await voice.calls.list({ limit: 10 });
console.log(page.data, page.nextCursor);

for await (const lead of voice.leads.list()) console.log(lead.name);
```

## Errors

```ts
import { WixzelError } from 'wixzel-voice';

try {
  await voice.leads.create({ name: 'Sam', phone: '12' });
} catch (err) {
  if (err instanceof WixzelError) console.log(err.code, err.message, err.details, err.requestId);
  else throw err; // WixzelConnectionError: the server did not answer
}
```

Check `code`, which stays the same. `message` may be reworded.

## Retries

It waits and tries again when the server is busy or the connection drops, twice by default (`maxRetries`). Requests that create or do something carry an idempotency key, so a retry never rings a phone twice. Changes that cannot be protected that way are not repeated.

To make your own retries safe too, pass a key:

```ts
await voice.calls.create({ agentId, to }, { idempotencyKey: `order-${orderId}` });
```

Every method takes `idempotencyKey`, `signal`, `timeoutMs` and `maxRetries` last.

## Recordings

```ts
import { writeFile } from 'node:fs/promises';

const recording = await voice.calls.getRecording(call.id);
await writeFile('call', recording.body!); // MP3 for Twilio calls, WAV for SIP calls
```

## Webhooks

Check that an event is from your server, using the body exactly as it arrived:

```ts
import express from 'express';
import { verifyWebhook } from 'wixzel-voice';

const app = express();
app.post('/hooks/voice', express.raw({ type: 'application/json' }), async (req, res) => {
  const event = await verifyWebhook(req.body, req.get('X-IntelliCall-Signature'), process.env.WEBHOOK_SECRET!)
    .catch(() => null);
  if (!event) return res.sendStatus(401);
  console.log(event.event, event.data);
  res.sendStatus(200);
});
```

The secret is under **Settings → Webhooks**.

## Coming from 0.x

1.0 is for a different API, so it is a new client with the same name:

- `baseUrl` is required: your own server.
- Keys start with `vk_`. Old `wv_` keys do not work.
- Names are `agentId`, not `agent_id`.
- Lists give `{ data, hasMore, nextCursor }`.
- `wixzel-voice/realtime` and `wixzel-voice/mascot` are gone. An agent's website widget has its face and voice built in: `voice.agents.getWidget(agentId)`.

0.13.0 stays on npm, but the service it talked to has closed.

## Licence

MIT
