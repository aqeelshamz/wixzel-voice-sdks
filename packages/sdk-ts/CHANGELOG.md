# Changelog

## 1.0.0

For the new Wixzel Voice, which runs on your own server (version 17 or later). The hosted service the 0.x versions used has closed.

- A new client for the new API. Every endpoint has a typed method, made from the API itself.
- `baseUrl` is required, and keys start with `vk_`.
- Await a list for one page, or loop over it with `for await` for everything.
- `verifyWebhook` checks an event's signature and reads it.
- Removed: `wixzel-voice/realtime`, `wixzel-voice/mascot`, and everything about the hosted service, such as balances, engines and cloned voices.

## 0.13.0 (2026-10-24)

- Signed-in meeting bots: `signed_in_bots` on `meetings.connectIntegration`, `signed_in` on `meetings.create` and `Meeting`. `api_key` may be left out to keep the stored key.

## 0.12.0 (2026-10-22)

Meetings.

- `meetings`: `retrieveIntegration`, `connectIntegration`, `deleteIntegration`,
  `create`, `list`, `retrieve` and `leave`. An agent joins a Zoom, Google Meet
  or Teams meeting through your own Attendee account.
- `Call.channel` can be `meeting`.

## 0.11.0 (2026-10-21)

WhatsApp.

- `whatsapp`: `listAccounts`, `createAccount`, `retrieveAccount`,
  `updateAccount`, `deleteAccount`, `refreshAccount`, `listTemplates`,
  `syncTemplates`, `createTemplate`, `deleteTemplate`, `send`, `listConversations`, `retrieveConversation`,
  `listScheduled` and `cancelScheduled`. `send` generates an
  `Idempotency-Key` unless you pass one.
- `Agent.whatsapp` and `CreateAgent.whatsapp` / `UpdateAgent.whatsapp`: the
  number an agent sends from on calls, its WhatsApp tools and templates.
- `KnowledgeFile` has `description`, `mime_type` and `sendable`, and `kind`
  can be `image` or `video`.
- `UsageComponent` includes `whatsapp`; `SCOPES` includes `whatsapp:read` and
  `whatsapp:write`.

## 0.10.0 (2026-10-21)

Draw an agent's mascot in your own web page.

- New subpath, `wixzel-voice/mascot`, for import and require. It is the
  same mascot runtime the share link, the website widget and the console
  use, so a spec looks the same everywhere.
- `mountMascot(target, { agent, spec, size })` draws `agent.mascot.spec` (or
  any spec, or the default green mascot) on a canvas inside `target`. It
  returns a controller with `play(move)`, `lookAt(x, y)`, `lookAround()`,
  `setState(state)`, `setMouth(shape)`, `setSpec(spec)` and `destroy()`.
- `controller.connect(session, handlers)` starts a realtime session with
  the mascot wired in: it thinks while connecting, listens while the user
  talks, lip-syncs to the agent's audio and gestures at what the agent
  says. `controller.handlers(handlers)` gives the same wiring for a
  `RealtimeSession` you create yourself.
- Also exported: `DEFAULT_MASCOT`, `PRESETS`, `normalizeSpec`, `MOVE_NAMES`,
  the `Mascot` class, `withMascot`, and the spec types.
- The main `wixzel-voice` entry does not import any of this, so server code
  loads nothing extra.
- The README is rewritten as a full guide, with pictures.

Fixed types:

- `agents.create` and `agents.update` typed `voice` as
  `VoiceConfig & Record<string, never>`, which no value could satisfy under
  `strict`. They now take a plain `VoiceConfig`.
- Request fields that have a default in the API were typed as required, so
  `agents.update(id, { opening_message })` did not compile without also
  sending `language` and `appointment_booking_enabled`. They are optional
  now: agent `language` and `appointment_booking_enabled`, `stt.language`,
  `realtime.language`, `turn_taking` and `human_transfer` settings, SIP
  trunk `port`, `transport` and `send_plus`, MCP server `transport` and
  `auth.type`, tool `method`, `timeout_ms` and `wait_for_result`,
  appointment `duration_minutes`, and voice `provider`. The types are now
  generated with `--default-non-nullable=false`. A few response fields that
  share those schemas, such as `Lead.fields`, are optional in the types as
  a result.

## 0.9.0 (2026-10-21)

Callers: who called your agents, and the blocklist.

- `callers`: `list`, `retrieve` and `update`. A caller is one person who
  called one agent, by Google sign-in, app account, phone number or
  browser. `list` filters by `agent_id`, and `blocked: 'true'` gives the
  blocklist. `update(id, { blocked: true })` blocks a caller: they cannot
  call that agent again from its share link, its website widget, the app,
  or by phone. `update(id, { blocked: false })` unblocks them. These use
  the `calls:read` and `calls:write` scopes.
- `Call` has `caller` (type `CallCaller`, or null): name, email, phone,
  how they were verified, location, platform, page URL, and whether they
  are blocked now. It is null for outbound calls and API sessions.
- `calls.list` takes `caller_id`.
- `MascotSharing` and `UpdateMascotSharing` have `caller_info`: `none`,
  `contact` or `google`. This is what a caller must give before a call
  through the share link or website widget.
- The `Caller`, `CallerList`, `UpdateCaller`, `CallerLocation`,
  `CallerPlatform`, `CallCaller` and `CallerListQuery` types.

## 0.8.0 (2026-10-21)

Mascots are part of agents. This is a breaking change.

Every agent now has exactly one mascot, as its `mascot` field. The separate
mascot resource is gone from the API, so it is gone from the SDK too.

Removed:

- `client.mascots` and the `Mascots` class, with `list`, `create`,
  `retrieve`, `update`, `delete`, `generate`, `createAgent` and
  `rotatePublicId`.
- `waitForMascot`. Use `waitForAgent` instead.
- The `mascots:read` and `mascots:write` scopes. Mascot calls now need
  `agents:read` and `agents:write`.
- The `Mascot`, `MascotList`, `CreateMascot`, `UpdateMascot`,
  `GenerateMascot`, `MascotKnowledgeInput` and `MascotAgentInput` types.

Added:

- `Agent` has `mascot` (type `AgentMascot`): its spec, welcome message,
  build status, source, brand, share id and sharing settings.
- `agents.create` takes an optional `mascot` with `spec` and
  `welcome_message`. Without it the agent gets the default green Wixzel
  mascot.
- `agents.generate(body)` makes an agent from a website, a description, or
  both, and answers at once with `mascot.status: 'building'`.
- `agents.updateMascot(id, body)` changes the spec, the welcome message or
  the sharing settings.
- `agents.generateMascot(id, body)` gives the mascot a new look and answers
  with `mascot.status: 'building'`.
- `agents.rotateMascotPublicId(id)` gives the mascot a new share id.
- `waitForAgent(client.agents, agent)` polls until the mascot is no longer
  building.
- The `AgentMascot`, `AgentMascotInput`, `UpdateAgentMascot`,
  `GenerateAgent` and `GenerateAgentMascot` types.
- `agents.delete` deletes the agent's mascot too.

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
