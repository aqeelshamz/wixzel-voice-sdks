# wixzel-voice

[![npm](https://img.shields.io/npm/v/wixzel-voice?style=flat-square&logo=npm&logoColor=white&label=npm&color=A0D425&labelColor=0D0D0D)](https://www.npmjs.com/package/wixzel-voice)
[![pub.dev](https://img.shields.io/pub/v/wixzel_voice?style=flat-square&logo=dart&logoColor=white&label=pub.dev&color=A0D425&labelColor=0D0D0D)](https://pub.dev/packages/wixzel_voice)
[![MIT](https://img.shields.io/badge/licence-MIT-A0D425?style=flat-square&labelColor=0D0D0D)](LICENSE)

Wixzel Voice is an API for AI voice agents. Your agents answer and place phone calls over your own carrier, and talk to people on your website or in your app.

This is the official TypeScript and JavaScript SDK. Every agent also has an animated face, its mascot, that you can share or draw in your own pages.

![Six Wixzel Voice mascots in a row, each a different shape and colour, mid-animation](https://voice.wixzel.com/sdk/hero.png)

## Install

```bash
npm install wixzel-voice
```

Node 20 or newer, browsers, and edge runtimes with `fetch`. No dependencies.

## Quickstart

```ts
import { WixzelVoice } from 'wixzel-voice';

const client = new WixzelVoice({ apiKey: process.env.WIXZEL_API_KEY! });
const agent = await client.agents.create({ name: 'Ava', system_prompt: 'You are the receptionist at Smile Dental. Be brief and friendly.', opening_message: 'Hi, this is Smile Dental. How can I help?', voice: { realtime: { model: 'google/gemini-live', voice: 'Charon' } } });
const call = await client.calls.create({ to: '+14155550123', agent_id: agent.id });
console.log(call.id, call.status);
```

Get an API key from the [dashboard](https://voice.wixzel.com). A phone call needs a carrier and a phone number first; see [Phone setup](#phone-setup). To talk to the agent in a browser with no phone number, see [Talk without a phone number](#talk-without-a-phone-number).

## How it works

![Two lanes. Phone: your carrier, then a phone number, then an agent with its mascot, then inbound and outbound calls. Apps and websites: your app or website, then a realtime session, then the same agent.](https://voice.wixzel.com/sdk/how-it-works.png)

- An **agent** is a prompt plus a voice engine. Each agent has a **mascot**, its animated face.
- **Phone**: you connect your own carrier (Twilio, Telnyx, Plivo, Vonage, Exotel, Vobiz or any SIP provider). You attach or buy phone numbers on it. The agent answers calls to those numbers and places calls from them.
- **Apps and websites**: your server creates a **realtime session**, and the browser or app talks to the same agent over a WebSocket. No phone number is needed.
- You pay for usage from a prepaid balance. Your carrier bills you for phone minutes at its own rates.

## Contents

- [Setup](#setup): the client, API keys, errors, retries, idempotency, pagination
- [Phone setup](#phone-setup): carriers and phone numbers
- [Agents](#agents): create one, pick an engine and a voice, or generate one from a website
- [Mascots](#mascots): the look, sharing, the website widget, and drawing it in your own app
- [Calls](#calls): outbound calls, test calls, transcripts, and talking without a phone number
- [Campaigns, leads and appointments](#campaigns-leads-and-appointments)
- [Callers](#callers): who called, and blocking
- [Knowledge bases](#knowledge-bases)
- [Tools and MCP integrations](#tools-and-mcp-integrations)
- [Cloned voices](#cloned-voices)
- [Webhooks](#webhooks)
- [Usage, balance and pricing](#usage-balance-and-pricing)
- [Using it with AI coding agents](#using-it-with-ai-coding-agents)
- [Every resource and method](#every-resource-and-method)

## Setup

### The client

```ts
import { WixzelVoice } from 'wixzel-voice';

const client = new WixzelVoice({ apiKey: process.env.WIXZEL_API_KEY! });
console.log(client.keyMode); // 'live' or 'test'
```

| Option | Default | |
|---|---|---|
| `apiKey` | required | `wv_live_…` or `wv_test_…` |
| `baseUrl` | `https://api.voice.wixzel.com` | For a self-hosted API |
| `apiVersion` | none | A `Wixzel-Version` date, such as `2026-09-01` |
| `timeoutMs` | 30000 | Per attempt |
| `maxRetries` | 2 | Retries after the first attempt |
| `fetch` | global | Bring your own |
| `defaultHeaders` | none | Sent on every request |

Every method takes a last `RequestOptions` argument: `idempotencyKey`, `signal`, `headers` and `maxRetries`.

`client.request(method, path, init)` calls any endpoint the SDK does not have a method for yet, with the same auth, retries and errors.

Keep secret keys on your server. Never put them in a web page or an app.

### API keys

Make your first key in the [dashboard](https://voice.wixzel.com). After that you can make keys with fewer permissions in code, for example one per customer or per service:

```ts
const key = await client.apiKeys.create({
  name: 'Booking service',
  scopes: ['agents:read', 'calls:read', 'calls:write'],
  spend_limit_micros: 20_000_000, // $20.00
});
console.log(key.key); // the secret, shown once; store it now

await client.apiKeys.rotate(key.id); // a new secret, the old one stops working
await client.apiKeys.revoke(key.id);
```

`SCOPES` lists every scope. Money amounts in the API are micro-dollars: 1,000,000 is $1.00.

### Errors

Every failure throws a `WixzelError` with the API's stable `code`. Match on `code`, because messages may be reworded.

```ts
import { WixzelError, WixzelConnectionError } from 'wixzel-voice';

try {
  await client.calls.create({ to: '+14155550123', agent_id: agent.id });
} catch (err) {
  if (WixzelError.is(err)) {
    if (err.is('insufficient_credits')) console.log('balance:', err.balance);
    console.log(err.status, err.code, err.message, err.requestId, err.docUrl);
  } else if (err instanceof WixzelConnectionError) {
    // No answer, even after retries. Retrying a request with an idempotency key is safe.
  }
}
```

### Retries

- `429`: retried after `Retry-After` (at most 10 seconds), up to `maxRetries` times. Rate-limited requests are never charged.
- Network failures, timeouts and `502` to `504`: retried only for `GET` and for requests with an idempotency key. `DELETE`, `PATCH` and other `POST` requests are never repeated after an unclear failure.
- `500` and other `4xx`: never retried.

### Idempotency

Three requests spend money: `calls.create`, `phoneNumbers.purchase` and `billing.createTopup`. The SDK sends an `Idempotency-Key` with each one and reuses it across its own retries, so a timeout never dials or buys twice. Pass your own key to make a retry from your side safe too:

```ts
import { lastResponse } from 'wixzel-voice';

const call = await client.calls.create(
  { to: '+14155550123', agent_id: agent.id },
  { idempotencyKey: `order-${orderId}` },
);
if (lastResponse(call)?.idempotentReplay) console.log('this call was already placed');
```

`agents.testCall` sends one too.

### Pagination

Every `list` returns a `Page`. Loop over it with `for await` to read every item; the next pages are fetched for you.

```ts
import type { Lead, Page } from 'wixzel-voice';

for await (const call of await client.calls.list({ status: 'completed', limit: 100 })) {
  console.log(call.id, call.duration_seconds);
}

// Or one page at a time
let page: Page<Lead> | null = await client.leads.list({ tag: 'clinic' });
while (page) {
  console.log(page.data.length, page.hasMore);
  page = await page.nextPage();
}
```

### Pinning a version

```ts
import { WixzelVoice } from 'wixzel-voice';

const pinned = new WixzelVoice({ apiKey: process.env.WIXZEL_API_KEY!, apiVersion: '2026-09-01' });
```

This sends `Wixzel-Version` on every request, so the API's behaviour only changes when you change the date.

## Phone setup

### Connect a carrier

A carrier is the company your phone numbers and minutes come from. Wixzel Voice does not sell numbers or minutes. Your carrier bills you directly.

The quickest way is the dashboard: open **SIP trunks**, choose your carrier under **Connect a carrier** (Telnyx, Vobiz, Twilio, Plivo, Vonage or Exotel), and paste its API keys. The trunk, the permissions and the number list are set up for you.

For any other SIP provider, or to do it in code, create a SIP trunk:

```ts
const trunk = await client.sipTrunks.create({
  name: 'Main carrier',
  host: 'example.pstn.twilio.com',
  username: 'wixzel',
  password: process.env.SIP_PASSWORD!,
});

// Two things to set at your carrier:
console.log('Allow calls from', trunk.platform_ip);        // outbound
console.log('Send inbound calls to', trunk.origination_uri); // inbound

// Free checks, for when calls do not connect
const status = await client.sipTrunks.status(trunk.id);
const probe = await client.sipTrunks.test(trunk.id);
const logs = await client.sipTrunks.logs(trunk.id);
```

The password is stored encrypted and never returned. The [carrier guides](https://docs.voice.wixzel.com/sip-trunks) show where each setting lives for each carrier.

### Phone numbers

Register a number you already have on the trunk, and choose the agent that answers it:

```ts
const number = await client.phoneNumbers.create({
  phone_number: '+14155550100',
  sip_trunk_id: trunk.id,
  inbound_agent_id: agent.id,
});

// Point it at another agent later
await client.phoneNumbers.update(number.id, { inbound_agent_id: otherAgent.id });

for await (const n of await client.phoneNumbers.list()) console.log(n.phone_number, n.inbound_agent_id);
```

On a trunk connected in the dashboard, you can see the numbers already on your carrier account, and buy new ones when `trunk.can_buy_numbers` is true:

```ts
const onAccount = await client.sipTrunks.listCarrierNumbers(trunk.id);
for (const n of onAccount.data) console.log(n.phone_number, n.attached ? 'in use' : 'free');

// Search is free and changes nothing
const found = await client.sipTrunks.searchAvailableNumbers(trunk.id, { country: 'IN', type: 'local', contains: '98' });
for (const n of found.data) console.log(n.phone_number, n.monthly_cost, n.currency);

// Buy one on your carrier account. It is registered and points at the agent.
const bought = await client.phoneNumbers.purchase({
  sip_trunk_id: trunk.id,
  phone_number: found.data[0]!.phone_number,
  country: 'IN',
  type: 'local',
  inbound_agent_id: agent.id,
});
console.log(bought.purchase_status); // 'complete', or 'pending' while the carrier finishes
```

Buying needs the `phone_numbers:purchase` scope. Many countries, India among them, need approved documents at your carrier before it sells a number there; if they are missing, the error says where to get them.

## Agents

### Create an agent

An agent is a prompt, an opening line, and a voice engine. Write the prompt like a short job description:

```ts
const agent = await client.agents.create({
  name: 'Ava',
  system_prompt: [
    'You are Ava, the receptionist at Smile Dental in Kochi.',
    'Answer questions about opening hours, prices and treatments.',
    'Offer to book a check-up. Ask for a name and a phone number.',
    'Keep every answer under two sentences.',
  ].join('\n'),
  opening_message: 'Hi, this is Ava from Smile Dental. How can I help?',
  language: 'en-IN',
  voice: { realtime: { model: 'google/gemini-live', voice: 'Charon' } },
  appointment_booking_enabled: true,
});

await client.agents.update(agent.id, { opening_message: 'Hello! Smile Dental, Ava speaking.' });
for await (const a of await client.agents.list()) console.log(a.id, a.name);
```

`update` changes only the fields you send. Sending `voice` replaces the whole voice object.

### Choose an engine and a voice

There are two kinds of engine:

- **Realtime**: one model hears, thinks and speaks. Gemini Live is the fastest and cheapest.
- **Composed**: speech-to-text, a language model and text-to-speech, from one family. The `sarvam` family speaks Indian languages end to end. The `classic` family is Deepgram, an OpenRouter model and ElevenLabs.

```ts
// Gemini Live
const gemini = { realtime: { model: 'google/gemini-live', voice: 'Charon' } };

// Sarvam, for Hindi, Malayalam, Tamil and other Indian languages
const sarvam = {
  stt: { model: 'sarvam/saaras-v3-realtime' },
  llm: { model: 'sarvam/sarvam-105b' },
  tts: { model: 'sarvam/bulbul-v3', voice: 'shubh' },
};

await client.agents.update(agent.id, { voice: sarvam, language: 'hi-IN' });
```

Ask the API which models, languages and voices are available now, rather than hardcoding them:

```ts
const engines = await client.engines.list();
for (const e of engines.data) console.log(e.id, e.kind, e.available);

const languages = await client.engines.languages('sarvam');
const voices = await client.engines.voices('gemini_live');
```

An unknown model or a voice from the wrong engine is refused when the agent is saved, with the valid choices in the error.

### Generate an agent from a website

Give a website, a description, or both. The agent comes back at once with a working prompt, and its mascot, knowledge base and final prompt are built in the background:

```ts
import { waitForAgent } from 'wixzel-voice';

let generated = await client.agents.generate({
  website_url: 'https://example.com',
  role: 'receptionist', // or 'support', 'sales', 'guide', or your own words
});
generated = await waitForAgent(client.agents, generated); // polls until the mascot is ready or failed
console.log(generated.name, generated.mascot.status, generated.knowledge_base_id);
```

## Mascots

Every agent has a mascot: a small JSON spec of a shape, two eyes and a smile, drawn live. It moves, blinks, and lip-syncs to the agent's voice. The same spec looks the same in the dashboard, on the share link, in the website widget, in the mobile app, and in your own pages.

### The default look

A new agent gets the default green mascot. It is in `agent.mascot.spec`:

```ts
const a = await client.agents.retrieve(agent.id);
console.log(a.mascot.spec.color, a.mascot.spec.shape.kind); // '#a0d425' 'squircle'
```

### Customize it

Send a new spec with `updateMascot`. It replaces the whole spec. Anything out of range is clamped, and the mouth is placed for you.

![A grid of eight mascots: the default lime squircle, then a circle, a blue drop, an orange cloud, a pink heart, a green pill, a brown flower and a purple blob, each with different eyes](https://voice.wixzel.com/sdk/mascot-looks.png)

```ts
await client.agents.updateMascot(agent.id, {
  spec: {
    name: 'Molly',
    color: '#1388ff',
    shape: { kind: 'drop', rotation: -8 }, // circle, drop, triangle, cloud, pill, flower, squircle, blob, heart
    eyes: { style: 'pill', color: '#ffffff', width: 0.2, height: 0.46, gap: 0.48 }, // pill, round, block, line
    personality: { bounce: 0.7, energy: 0.5 },
  },
  welcome_message: 'Hi! I’m Molly from Smile Dental. Tap Call to talk to me.',
});
```

`PRESETS` in `wixzel-voice/mascot` has eight ready-made looks to start from.

### Generate a new look

From a website, a description, or nothing for a surprise. The agent's prompt is not changed:

```ts
import { waitForAgent } from 'wixzel-voice';

await client.agents.generateMascot(agent.id, { description: 'A calm dental clinic. Teal.' });
const updated = await waitForAgent(client.agents, agent.id);
console.log(updated.mascot.spec);
```

### Share link and website widget

Turn on a share link, a widget for your website, or both. Set `caller_info` to choose what callers must give before a call: `none`, `contact` (a name and a phone number or email), or `google` (a Google sign-in).

```ts
const shared = await client.agents.updateMascot(agent.id, {
  sharing: {
    link: true,
    embed: true,
    embed_origins: ['https://example.com', 'https://www.example.com'],
    caller_info: 'contact',
    max_call_seconds: 300,
  },
});

const id = shared.mascot.public_id!;
console.log(`https://voice.wixzel.com/m?id=${id}`); // the share link
```

Then add one line to your website:

```html
<script src="https://voice.wixzel.com/embed.js" data-mascot="m_4fT9qLx2Bv8K" async></script>
```

Calls through the link and the widget are billed to you, within the limits in `sharing` (`max_call_seconds`, `daily_minutes`, `calls_per_visitor_daily`, `max_concurrent_calls`). Turning either on needs the `calls:write` scope as well. `rotateMascotPublicId` gives a new id, and the old link and widget stop working at once.

![A dental clinic website in a browser window, with the mascot widget open at the bottom right: a speech bubble, the mascot, and a Call button](https://voice.wixzel.com/sdk/mascot-on-website.png)

### Draw it in your own web app

`wixzel-voice/mascot` draws the mascot on a canvas in your page. It is the same code the widget uses.

![A phone app screen with a large mascot, a greeting in a speech bubble above it, and a Talk button below](https://voice.wixzel.com/sdk/mascot-in-app.png)

```ts
import { mountMascot } from 'wixzel-voice/mascot';

// `agent` is an agent from the API, sent to the page by your server
const face = mountMascot(document.getElementById('face')!, { agent, size: 240 });

face.play('hello'); // also: happy, nod, shake, jump, dance, think, surprised, sad, wiggle, look
face.lookAt(200, 120); // look toward a point on the page
face.setSpec(agent.mascot.spec); // change the look without restarting
// face.destroy() when the element goes away
```

Without `agent` or `spec` it draws the default mascot. Pass `followPointer: true` to make the eyes follow the pointer. `DEFAULT_MASCOT`, `PRESETS`, `normalizeSpec`, `MOVE_NAMES` and the `Mascot` class are exported too.

The main `wixzel-voice` import does not load any of this, so server code pays nothing for it.

### Lip-sync to a live call

`face.connect` starts a realtime session with the mascot wired in. It thinks while connecting, listens while the user talks, moves its mouth with the agent's audio, and reacts to what the agent says:

```ts
const call = await face.connect(session, {
  onTranscript: ({ role, text }) => console.log(role, text),
  onEnd: (reason) => console.log('ended', reason),
});
// later: await call.end();
```

`session` comes from `client.realtime.createSession` on your server; see [Talk without a phone number](#talk-without-a-phone-number). If you create the `RealtimeSession` yourself, pass `face.handlers(yourHandlers)` to it instead.

## Calls

### Place an outbound call

```ts
const call = await client.calls.create({
  to: '+14155550123',
  agent_id: agent.id,
  from_number_id: number.id, // optional; defaults to the agent's outbound number
  metadata: { order_id: 'A-991' }, // kept on the call and sent back in webhooks
});
```

The agent's outbound number is `outbound_phone_number_id` on the agent. Calls cost credit per second while they are live. If the balance is too low, the call is refused with `insufficient_credits`.

### Test call

Ring a phone and have the agent say one line, then hang up. Use it to check the trunk and the voice:

```ts
await client.agents.testCall(agent.id, { to: '+14155550123', phrase: 'This is a test call. Goodbye.' });
```

### List calls, read transcripts, hang up

```ts
for await (const c of await client.calls.list({ agent_id: agent.id, status: 'completed' })) {
  console.log(c.id, c.direction, c.channel, c.duration_seconds, c.cost_micros);
}

const detail = await client.calls.retrieve(call.id); // transcript, recording, failure reason
const transcript = await client.calls.transcript(call.id);
for (const line of transcript.data) console.log(line.role, line.content);

await client.calls.hangup(call.id); // ends a live call; billing stops
await client.calls.delete(call.id); // removes the log, transcript and recording
```

When a call does not connect, `detail.failure_code` and `detail.failure_reason` say why.

### Talk without a phone number

A realtime session lets someone talk to an agent in a browser or an app. It is billed and logged like a call, with `channel: 'web'`.

**1. On your server**, create a session. It needs your API key, so it must run on the server:

```ts
// For example in an Express route: POST /api/voice-session
const session = await client.realtime.createSession({
  agent_id: agent.id,
  allowed_origins: ['https://app.example.com'],
  max_duration_seconds: 600,
});
// Send { url: session.url, client_secret: session.client_secret } to the page.
```

The secret is single use and expires after one minute.

**2. In the browser**, connect with `wixzel-voice/realtime`. It handles the microphone, playback and interruptions:

```ts
import { RealtimeSession } from 'wixzel-voice/realtime';

const res = await fetch('/api/voice-session', { method: 'POST' });
const info = await res.json();

const voiceCall = await RealtimeSession.connect(info, {
  onStatus: (status) => console.log(status), // requesting-mic, connecting, live, ended
  onTranscript: ({ role, text }) => console.log(role, text),
  onFailure: (kind) => console.log('could not start:', kind), // mic-denied, insecure-context, …
  onEnd: (reason) => console.log('ended', reason),
  tools: {
    // Client tools the agent can call in this page
    open_page: ({ path }) => { location.href = String(path); },
  },
});

voiceCall.setMuted(true);
await voiceCall.end();
```

The page must be served over `https` (or `localhost`). Add the mascot with [`face.connect`](#lip-sync-to-a-live-call).

**In Node**, or anything else with a WebSocket, use the protocol directly. Messages are JSON; audio is base64 G.711 µ-law, 8 kHz, mono, in 20 ms frames of 160 bytes. This example sends silence and prints what the agent says (Node 22 and newer have `WebSocket` built in):

```ts
const s = await client.realtime.createSession({ agent_id: agent.id });
const ws = new WebSocket(`${s.url}?client_secret=${encodeURIComponent(s.client_secret.value)}`);
const silence = Buffer.alloc(160, 0xff).toString('base64');
let timer: ReturnType<typeof setInterval> | undefined;

ws.onopen = () => { timer = setInterval(() => ws.send(JSON.stringify({ type: 'audio', audio: silence })), 20); };
ws.onmessage = (e) => {
  const msg = JSON.parse(String(e.data));
  if (msg.type === 'transcript') console.log(msg.role, msg.text);
  if (msg.type === 'audio') { /* msg.audio: the agent's voice, to play */ }
  if (msg.type === 'session.ended') { clearInterval(timer); ws.close(); }
};
setTimeout(() => ws.send(JSON.stringify({ type: 'session.end' })), 15_000);
```

The full protocol is in the [realtime guide](https://docs.voice.wixzel.com/realtime). For Flutter, the [Dart SDK](https://pub.dev/packages/wixzel_voice) has the client.

## Campaigns, leads and appointments

A lead is a person to call. A campaign calls a list of leads with one agent.

```ts
const lead = await client.leads.create({ name: 'Asha', phone_number: '+919800000001', tags: ['clinic'] });
const result = await client.leads.bulkCreate({
  leads: [
    { name: 'Rahul', phone_number: '+919800000002' },
    { name: 'Priya', phone_number: '+919800000003', fields: { city: 'Chennai' } },
  ],
});

const campaign = await client.campaigns.create({
  name: 'October check-up reminders',
  agent_id: agent.id,
  lead_ids: [lead.id],
  scheduled_at: '2026-11-01T04:30:00.000Z', // optional; leave out to start by hand
});
await client.campaigns.start(campaign.id);
await client.campaigns.pause(campaign.id);
```

An agent with `appointment_booking_enabled: true` books appointments during calls. You can read and manage them too:

```ts
for await (const appt of await client.appointments.list()) console.log(appt.client_name, appt.date_time, appt.status);

await client.appointments.create({
  agent_id: agent.id,
  lead_id: lead.id,
  phone_number: lead.phone_number,
  date_time: '2026-11-03T05:00:00.000Z',
  duration_minutes: 30,
});
```

## Callers

A caller is one person who called one agent. For web calls you see their approximate location (from their IP address, which is kept only as a hash), their browser and device, and the page they were on. With `caller_info` set to `contact` or `google`, you also get their name and contact.

![A list of calls. Each row shows a caller, such as Asha, Kochi, IN, Chrome on Android, with the agent, the length and the status. One row is marked Blocked.](https://voice.wixzel.com/sdk/dashboard-calls.png)

```ts
for await (const c of await client.callers.list({ agent_id: agent.id })) {
  console.log(c.name, c.location.city, c.location.country, c.platform.browser, c.platform.os, c.call_count);
}

// The same details are on each call
const withCaller = await client.calls.retrieve(call.id);
console.log(withCaller.caller?.name, withCaller.caller?.platform.source); // share_link, website, app or phone

// All calls from one caller
const theirCalls = await client.calls.list({ caller_id: callerId });
```

Block a caller, and they cannot call that agent again from the share link, the widget, the app, or by phone:

```ts
await client.callers.update(callerId, { blocked: true });
const blocklist = await client.callers.list({ agent_id: agent.id, blocked: 'true' });
await client.callers.update(callerId, { blocked: false }); // unblock
```

## Knowledge bases

A knowledge base holds the facts an agent can use: basic information, FAQs, and documents it searches during calls.

Read a website into a draft, check it, then save it and give it to the agent:

```ts
const draft = await client.knowledgeBases.importFromWebsite('https://example.com'); // nothing is saved yet

const kb = await client.knowledgeBases.create({
  name: draft.name,
  description: draft.description,
  basic_info: draft.basic_info,
  faqs: draft.faqs,
  other_info: draft.other_info,
  source_url: draft.source_url,
});
await client.agents.update(agent.id, { knowledge_base_id: kb.id });
```

Add documents (PDF, DOCX, TXT, MD, CSV or HTML, up to 5 at a time), or one from a public URL:

```ts
import { readFile } from 'node:fs/promises';

const added = await client.knowledgeBases.addFiles(kb.id, [
  { filename: 'price-list.pdf', data: await readFile('price-list.pdf') },
]);
await client.knowledgeBases.addFiles(kb.id, { url: 'https://example.com/menu.pdf' });

// Each file is 'processing' until it is ready
const file = await client.knowledgeBases.retrieveFile(kb.id, added.data[0]!.id);
console.log(file.status);
```

`importFile` reads one document into a draft, the same way as `importFromWebsite`.

## Tools and MCP integrations

### Tools

A tool is something the agent can do during a call. A `webhook` tool calls your server. A `client` tool runs in the page or app the person is talking from.

```ts
const tool = await client.tools.create({
  type: 'webhook',
  name: 'check_order_status',
  description: 'Look up where an order is. Use it when the caller asks about an order.',
  parameters: {
    type: 'object',
    properties: { order_id: { type: 'string', description: 'The order number' } },
    required: ['order_id'],
  },
  webhook: { url: 'https://api.example.com/orders/status', method: 'POST' },
});

const test = await client.tools.test(tool.id, { arguments: { order_id: 'A-991' } });
console.log(test.ok, test.output);

await client.agents.update(agent.id, { tool_ids: [tool.id] });
```

A client tool has `type: 'client'`. In the browser, handle it in the `tools` option of `RealtimeSession.connect`. The website widget can run client tools too.

### MCP integrations

Agents can use tools from any MCP server, such as your CRM or calendar, during calls:

```ts
const crm = await client.mcpServers.create({
  name: 'HubSpot',
  url: 'https://mcp.example.com/mcp',
  auth: { type: 'headers', headers: [{ name: 'Authorization', value: `Bearer ${process.env.CRM_TOKEN}` }] },
});

// For a server that signs in with OAuth: create it with auth: { type: 'oauth' }, then
// const { authorization_url } = await client.mcpServers.startOAuth(crm.id); and open that URL.

await client.mcpServers.refresh(crm.id); // read its tool list again
await client.agents.update(agent.id, { mcp_server_ids: [crm.id] });
```

## Cloned voices

`voices.create` clones one person's voice from recordings. It charges a one-off fee from your balance. `consent: true` records that the voice is yours, or that the speaker agreed to it being cloned and used on calls.

```ts
import { readFile } from 'node:fs/promises';

const voice = await client.voices.create({
  name: 'Dr. Meera, front desk',
  provider: 'sarvam', // or 'elevenlabs' (the default), for the classic engine
  language: 'ml-IN', // required for sarvam
  consent: true,
  files: [await readFile('meera.mp3')], // or audio_urls: ['https://example.com/meera.mp3']
});

// Use it on one of the engines in voice.engines
await client.agents.update(agent.id, {
  voice: {
    stt: { model: 'sarvam/saaras-v3-realtime' },
    llm: { model: 'sarvam/sarvam-105b' },
    tts: { model: 'sarvam/bulbul-v3', voice: voice.provider_voice_id },
  },
});

const clip = await client.voices.preview(voice.id, { language: 'hi-IN' }); // mp3 bytes, not charged
```

The create is not retried after an unclear failure, because it spends credit. List your voices before trying again. Gemini Live cannot speak in a cloned voice.

## Webhooks

Wixzel Voice can send events to your server: `inboundCall`, `outboundCall`, `callCompleted`, `callTransferred`, `transferFailed`, `leadCreated`, `leadQualified`, `campaignCompleted`, `appointmentBooked` and `appointmentCanceled`.

```ts
await client.webhooks.update({
  url: 'https://example.com/hooks/wixzel',
  enabled: true,
  events: ['callCompleted', 'appointmentBooked'],
});
const { secret } = await client.webhooks.rotateSecret(); // shown once; the old secret stops working
await client.webhooks.test({ event: 'callCompleted' });

for await (const d of await client.webhooks.deliveries()) console.log(d.event, d.status, d.response_status);
```

Each event is signed. `X-Wixzel-Signature` is the HMAC-SHA256 of the raw body, in hex, keyed with your secret. Check it with `node:crypto` before you trust the event:

```ts
import { createHmac, timingSafeEqual } from 'node:crypto';

// With express.raw({ type: 'application/json' }), not express.json()
app.post('/hooks/wixzel', (req, res) => {
  const expected = createHmac('sha256', process.env.WIXZEL_WEBHOOK_SECRET!).update(req.body).digest('hex');
  const got = req.get('x-wixzel-signature') ?? '';
  if (got.length !== expected.length || !timingSafeEqual(Buffer.from(got), Buffer.from(expected))) {
    return res.sendStatus(401);
  }
  const event = JSON.parse(req.body.toString('utf8'));
  console.log(event.event); // such as 'callCompleted'
  res.sendStatus(200);
});
```

## Usage, balance and pricing

```ts
const balance = await client.billing.balance();
console.log(balance.balance_display, balance.available_micros);

const summary = await client.usage.summary({ start: '2026-10-01T00:00:00.000Z', end: '2026-11-01T00:00:00.000Z' });
console.log(summary.total_display, summary.by_component);

for await (const e of await client.usage.events({ component: 'tts' })) console.log(e);
for await (const entry of await client.billing.ledger()) console.log(entry);

// Add credit: open the checkout_url in a browser to pay
const topup = await client.billing.createTopup({ amount_usd: 25, return_url: 'https://example.com/billing' });
console.log(topup.checkout_url);
```

Prices per minute come from `engines.list()`. Each model has a `price_micros` and a `unit`, and `default: true` marks the model an engine uses when you name none:

```ts
const { data } = await client.engines.list();
for (const engine of data) {
  for (const m of engine.models) console.log(engine.id, m.component, m.model, m.price_micros, m.unit);
}
```

The [voice engines page](https://docs.voice.wixzel.com/voice-engines) has the current per-minute prices. Gemini Live and Sarvam are the lowest.

## Using it with AI coding agents

Wixzel Voice has an MCP server, so an AI coding agent can set up carriers, numbers and agents, place test calls and read transcripts for you. Its tools cover the same API as this SDK.

**Claude Code**

```bash
claude mcp add --transport http wixzel-voice https://mcp.voice.wixzel.com/mcp
```

Then type `/mcp` and choose **Authenticate** to sign in. No key is pasted.

**Codex** (`~/.codex/config.toml`)

```toml
[mcp_servers.wixzel-voice]
command = "npx"
args = ["-y", "wixzel-voice-mcp"]
env = { WIXZEL_API_KEY = "wv_live_..." }
```

**Cursor** (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "wixzel-voice": {
      "command": "npx",
      "args": ["-y", "wixzel-voice-mcp"],
      "env": { "WIXZEL_API_KEY": "wv_live_..." }
    }
  }
}
```

See the [MCP server guide](https://docs.voice.wixzel.com/mcp-server) for other clients.

## Browsers

The SDK runs in browsers, but keep secret keys on a server. The API's CORS policy does not show `Retry-After`, `X-Wixzel-Balance` or `Idempotent-Replay` to page scripts yet, so `retryAfter`, `balance` and `idempotentReplay` are empty there.

## Every resource and method

Each method is one API call. This table is generated from `OPERATIONS` in `src/operations.ts`, which a test checks against the API's OpenAPI document.

| Resource | Method | Endpoint |
|---|---|---|
| `client.webhooks` | `retrieve` | `GET /v1/webhook` |
|  | `update` | `PATCH /v1/webhook` |
|  | `rotateSecret` | `POST /v1/webhook/rotate-secret` |
|  | `test` | `POST /v1/webhook/test` |
|  | `deliveries` | `GET /v1/webhook/deliveries` |
| `client.engines` | `list` | `GET /v1/engines` |
|  | `languages` | `GET /v1/engines/{engine}/languages` |
|  | `voices` | `GET /v1/engines/{engine}/voices` |
| `client.agents` | `list` | `GET /v1/agents` |
|  | `create` | `POST /v1/agents` |
|  | `retrieve` | `GET /v1/agents/{id}` |
|  | `update` | `PATCH /v1/agents/{id}` |
|  | `delete` | `DELETE /v1/agents/{id}` |
|  | `testCall` | `POST /v1/agents/{id}/test-call` |
|  | `generate` | `POST /v1/agents/generate` |
|  | `updateMascot` | `PATCH /v1/agents/{id}/mascot` |
|  | `generateMascot` | `POST /v1/agents/{id}/mascot/generate` |
|  | `rotateMascotPublicId` | `POST /v1/agents/{id}/mascot/rotate-public-id` |
| `client.calls` | `create` | `POST /v1/calls` |
|  | `list` | `GET /v1/calls` |
|  | `retrieve` | `GET /v1/calls/{id}` |
|  | `delete` | `DELETE /v1/calls/{id}` |
|  | `hangup` | `POST /v1/calls/{id}/hangup` |
|  | `transcript` | `GET /v1/calls/{id}/transcript` |
| `client.callers` | `list` | `GET /v1/callers` |
|  | `retrieve` | `GET /v1/callers/{id}` |
|  | `update` | `PATCH /v1/callers/{id}` |
| `client.realtime` | `createSession` | `POST /v1/realtime/sessions` |
| `client.leads` | `list` | `GET /v1/leads` |
|  | `create` | `POST /v1/leads` |
|  | `bulkCreate` | `POST /v1/leads/bulk` |
|  | `retrieve` | `GET /v1/leads/{id}` |
|  | `update` | `PATCH /v1/leads/{id}` |
|  | `delete` | `DELETE /v1/leads/{id}` |
| `client.campaigns` | `list` | `GET /v1/campaigns` |
|  | `create` | `POST /v1/campaigns` |
|  | `retrieve` | `GET /v1/campaigns/{id}` |
|  | `delete` | `DELETE /v1/campaigns/{id}` |
|  | `start` | `POST /v1/campaigns/{id}/start` |
|  | `pause` | `POST /v1/campaigns/{id}/pause` |
| `client.knowledgeBases` | `list` | `GET /v1/knowledge-bases` |
|  | `create` | `POST /v1/knowledge-bases` |
|  | `importFromWebsite` | `POST /v1/knowledge-bases/import` |
|  | `importFile` | `POST /v1/knowledge-bases/import-file` |
|  | `listFiles` | `GET /v1/knowledge-bases/{id}/files` |
|  | `addFiles` | `POST /v1/knowledge-bases/{id}/files` |
|  | `retrieveFile` | `GET /v1/knowledge-bases/{id}/files/{fileId}` |
|  | `deleteFile` | `DELETE /v1/knowledge-bases/{id}/files/{fileId}` |
|  | `retrieve` | `GET /v1/knowledge-bases/{id}` |
|  | `update` | `PATCH /v1/knowledge-bases/{id}` |
|  | `delete` | `DELETE /v1/knowledge-bases/{id}` |
| `client.phoneNumbers` | `list` | `GET /v1/phone-numbers` |
|  | `create` | `POST /v1/phone-numbers` |
|  | `purchase` | `POST /v1/phone-numbers/purchase` |
|  | `retrieve` | `GET /v1/phone-numbers/{id}` |
|  | `update` | `PATCH /v1/phone-numbers/{id}` |
|  | `delete` | `DELETE /v1/phone-numbers/{id}` |
| `client.sipTrunks` | `list` | `GET /v1/sip-trunks` |
|  | `create` | `POST /v1/sip-trunks` |
|  | `retrieve` | `GET /v1/sip-trunks/{id}` |
|  | `update` | `PATCH /v1/sip-trunks/{id}` |
|  | `delete` | `DELETE /v1/sip-trunks/{id}` |
|  | `status` | `GET /v1/sip-trunks/{id}/status` |
|  | `logs` | `GET /v1/sip-trunks/{id}/logs` |
|  | `test` | `POST /v1/sip-trunks/{id}/test` |
|  | `listCarrierNumbers` | `GET /v1/sip-trunks/{id}/carrier-numbers` |
|  | `searchAvailableNumbers` | `GET /v1/sip-trunks/{id}/available-numbers` |
| `client.mcpServers` | `list` | `GET /v1/mcp-servers` |
|  | `create` | `POST /v1/mcp-servers` |
|  | `retrieve` | `GET /v1/mcp-servers/{id}` |
|  | `update` | `PATCH /v1/mcp-servers/{id}` |
|  | `delete` | `DELETE /v1/mcp-servers/{id}` |
|  | `refresh` | `POST /v1/mcp-servers/{id}/refresh` |
|  | `startOAuth` | `POST /v1/mcp-servers/{id}/oauth/start` |
| `client.tools` | `list` | `GET /v1/tools` |
|  | `create` | `POST /v1/tools` |
|  | `retrieve` | `GET /v1/tools/{id}` |
|  | `update` | `PATCH /v1/tools/{id}` |
|  | `delete` | `DELETE /v1/tools/{id}` |
|  | `test` | `POST /v1/tools/{id}/test` |
| `client.voices` | `list` | `GET /v1/voices` |
|  | `create` | `POST /v1/voices` |
|  | `retrieve` | `GET /v1/voices/{id}` |
|  | `preview` | `GET /v1/voices/{id}/preview` |
|  | `update` | `PATCH /v1/voices/{id}` |
|  | `delete` | `DELETE /v1/voices/{id}` |
| `client.appointments` | `list` | `GET /v1/appointments` |
|  | `create` | `POST /v1/appointments` |
|  | `retrieve` | `GET /v1/appointments/{id}` |
|  | `update` | `PATCH /v1/appointments/{id}` |
|  | `delete` | `DELETE /v1/appointments/{id}` |
| `client.usage` | `events` | `GET /v1/usage/events` |
|  | `summary` | `GET /v1/usage/summary` |
| `client.billing` | `balance` | `GET /v1/billing/balance` |
|  | `ledger` | `GET /v1/billing/ledger` |
|  | `createTopup` | `POST /v1/billing/topups` |
| `client.apiKeys` | `list` | `GET /v1/api-keys` |
|  | `create` | `POST /v1/api-keys` |
|  | `revoke` | `DELETE /v1/api-keys/{id}` |
|  | `rotate` | `POST /v1/api-keys/{id}/rotate` |

Helpers outside the client:

| Import | What it does |
|---|---|
| `waitForAgent(client.agents, agent)` from `wixzel-voice` | Polls until the agent's mascot is no longer `building` |
| `RealtimeSession`, `requestMicrophone` from `wixzel-voice/realtime` | Talk to an agent in a browser |
| `mountMascot`, `DEFAULT_MASCOT`, `PRESETS`, `normalizeSpec`, `Mascot`, `withMascot` from `wixzel-voice/mascot` | Draw a mascot and wire it to a realtime session |
| `WixzelError`, `WixzelConnectionError`, `lastResponse`, `Page`, `OPERATIONS`, `SCOPES`, `VERSION` from `wixzel-voice` | Errors, response details, pagination and constants |

## Links

- [Documentation](https://docs.voice.wixzel.com) and the [API reference](https://docs.voice.wixzel.com/api-reference)
- [Dashboard](https://voice.wixzel.com), for API keys, carriers, agents, calls and billing
- [Changelog](CHANGELOG.md)
- [Source](https://github.com/aqeelshamz/wixzel-voice-sdks), where issues and pull requests are read
- [`wixzel_voice`](https://pub.dev/packages/wixzel_voice), the same SDK for Dart and Flutter
- [`wixzel-voice-mcp`](https://www.npmjs.com/package/wixzel-voice-mcp), the MCP server

Up to 0.3.0 this package was called `wixzel-phone`. `WixzelPhone` still works as an old name for `WixzelVoice`.

## License

MIT. See [LICENSE](LICENSE).
