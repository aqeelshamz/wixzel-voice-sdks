# Changelog

## 0.7.0 (2026-10-20)

Mascots, tools, and documents in knowledge bases.

- `mascots`: `list`, `create`, `retrieve`, `update`, `delete`, `generate`,
  `createAgent` and `rotatePublicId`. A mascot is an animated character with
  an agent and knowledge base behind it. `generate` builds one on the server
  from a website, a description, or nothing, and answers with
  `status: 'building'`; `waitForMascot(client.mascots, m)` polls until it is
  ready. New scopes `mascots:read` and `mascots:write`, and the `Mascot`,
  `MascotSpec`, `MascotSharing` and related types.
- Realtime: `onAgentAudio` hands over each chunk of agent audio as it is
  scheduled, with the AudioContext time it will play, so lip-sync and
  mascots land on the exact syllable. `onAgentAudioClear` fires when an
  interruption drops what was queued.

- `tools`: `list`, `create`, `retrieve`, `update`, `delete` and `test`. A
  `webhook` tool calls your endpoint during a call; a `client` tool asks the
  caller's app to do something over the realtime session.
- `knowledgeBases.importFromWebsite(url)` and `importFile(file)` draft a
  knowledge base without saving it, and `listFiles`, `addFiles`,
  `addFileFromUrl`, `retrieveFile` and `deleteFile` manage the documents
  agents search during calls.

## 0.6.0 (2026-10-09)

Numbers on a connected carrier account.

- `sipTrunks.listCarrierNumbers(id)` lists the numbers on the carrier account
  behind a trunk that was connected in one step, each marked with whether it
  already rings here.
- `sipTrunks.searchAvailableNumbers(id, { country, type, contains, area_code, limit })`
  finds numbers the carrier will sell, with the carrier's own prices in its
  own currency. It is free.
- `phoneNumbers.purchase(body)` buys one on the customer's own carrier
  account, points it at the trunk and registers it. The carrier bills the
  account; Wixzel sells no numbers. An `Idempotency-Key` is generated unless
  you pass one, so a retry never buys twice. It needs the new
  `phone_numbers:purchase` scope.
- `SipTrunk` gains `carrier` and `can_buy_numbers`, and the types
  `NumberType`, `AvailablePhoneNumber`, `AvailablePhoneNumberList`,
  `CarrierNumber`, `CarrierNumberList`, `PurchasePhoneNumber`,
  `PurchasedPhoneNumber` and `AvailableNumbersQuery` are exported.

This release also carries 0.5.0, which was never published to npm.


Cloned voices.

- `client.voices`: `list`, `create`, `retrieve`, `preview`, `update` and
  `delete`, with the `Voice`, `VoiceList`, `CreateVoice`, `UpdateVoice` and
  `CreateVoiceParams` types. They need the new `voices:read` and
  `voices:write` scopes.
- `create` takes the recordings as `files` (Blobs, Files, Buffers or
  `{ data, filename, contentType? }`), sent as `multipart/form-data`, or as
  `audio_urls`, sent as JSON. Bare bytes are named and typed from their first
  bytes, so a Buffer read from an mp3 or wav needs no filename. It charges a
  one-off fee and takes no idempotency key, so it is not retried on an
  ambiguous failure.
- `preview` returns the clip as a `Uint8Array` of mp3, with the response
  metadata on it as usual.
- `UsageComponent` includes `voice_clone`.

## 0.5.0 (2026-10-07)

Realtime: a level for the agent's voice.

- `RealtimeHandlers.onAgentLevel(level)` reports the agent's playback level,
  0–1, once per animation frame while the agent is audible and a single 0 when
  it stops. It is measured through an `AnalyserNode` beside the speakers, only
  when the handler is given, so sessions without it are unchanged. Pair it
  with `onLevel` (the microphone) for a visualizer that shows who is talking.

## 0.4.0 (2026-09-29)

Renamed from `wixzel-phone` to `wixzel-voice`, because the product is called
Wixzel Voice again. The API surface is unchanged.

- Install `wixzel-voice`, and import from `wixzel-voice` and
  `wixzel-voice/realtime`.
- The client class is `WixzelVoice`, with `WixzelVoiceOptions`. The old names,
  `WixzelPhone` and `WixzelPhoneOptions`, are kept as deprecated aliases of the
  same class and type, so existing code only has to change its import.
- The default base URL is now `https://api.voice.wixzel.com`.
  `https://api.phone.wixzel.com` keeps serving, so `wixzel-phone` 0.3.0 and
  earlier keep working without a change.
- Requests send `User-Agent: wixzel-voice/0.4.0` and
  `X-Wixzel-Client: wixzel-voice-ts/0.4.0`, and error messages the SDK raises
  itself begin `wixzel-voice:`.

## 0.3.0

Realtime: talk to an agent from a browser or an app, with no SIP trunk.

- `client.realtime.createSession()` — server-side. Mints a one-minute,
  single-use `client_secret` for `wss /v1/realtime`. Nothing is charged until
  a client connects; the session then bills, counts toward concurrency and is
  logged exactly like a call.
- `wixzel-phone/realtime` — a new, browser-only entry point. `RealtimeSession`
  handles the microphone (an inlined µ-law AudioWorklet, so there is no file
  to host), playback, barge-in, mute and transcripts. `requestMicrophone()`
  lets a page ask for the mic before it mints a session.
- `Call` gains `channel` (`phone` or `web`), and `calls.list()` takes
  `channel` as a filter.

## 0.2.0

Eight operations the published 0.1.0 did not have, which is the whole reason
for a minor rather than a patch: 0.1.0 claimed to cover every `/v1` operation
and, as the API grew, stopped doing so.

- `client.webhooks` — `retrieve`, `update`, `rotateSecret`, `test` and
  `deliveries`. A singleton, so there is no `list`; `deliveries()` pages
  through delivery attempts, one record per POST we made.
- `client.engines.languages()` and `client.engines.voices()`.
- `client.agents.testCall()`.

## 0.1.0

First release. Every `/v1` operation as a typed method, cursor pagination with `for await`, automatic idempotency keys on the money paths, retries on rate limits and transient failures, and structured errors with the API's `code`, `request_id` and `doc_url`.
