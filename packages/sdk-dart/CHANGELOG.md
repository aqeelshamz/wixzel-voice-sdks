## 0.6.0 (2026-10-20)

Mascots, tools, and documents in knowledge bases.

- `mascots`: `list`, `create`, `retrieve`, `update`, `delete`, `generate`,
  `createAgent` and `rotatePublicId`. A mascot is an animated character with
  an agent and knowledge base behind it; `generate` builds one on the server
  and comes back with `status` `building`. With the `Mascot`, `CreateMascot`,
  `UpdateMascot`, `GenerateMascot` and `MascotSourceType` types and the
  `mascotsRead` / `mascotsWrite` scopes. A mascot's `spec` and `sharing` are
  kept as JSON. `CreateMascot` takes `welcomeMessage`.

- `tools`: `list`, `create`, `retrieve`, `update`, `delete` and `test`, with
  the `Tool`, `CreateTool`, `UpdateTool` and `ToolTestResult` types.
- `knowledgeBases.importFromWebsite` and `importFile` return a
  `KnowledgeBaseDraft` without saving it; `listFiles`, `addFiles`,
  `addFileFromUrl`, `retrieveFile` and `deleteFile` manage the documents
  agents search during calls.

## 0.5.0 (2026-10-09)

Numbers on a connected carrier account.

- `sipTrunks.listCarrierNumbers(id)` lists the numbers on the carrier account
  behind a trunk that was connected in one step, as `CarrierNumber`s.
- `sipTrunks.searchAvailableNumbers(id, country: ..., type: ..., contains: ...)`
  finds numbers the carrier will sell, as `AvailablePhoneNumber`s with the
  carrier's own prices in its own currency. It is free.
- `phoneNumbers.purchase(PurchasePhoneNumber(...))` buys one on the
  customer's own carrier account, points it at the trunk and registers it,
  returning a `PurchasedPhoneNumber`. The carrier bills the account; Wixzel
  sells no numbers. An `Idempotency-Key` is generated unless you pass
  `idempotencyKey`, so a retry never buys twice. It needs the new
  `ApiScope.phoneNumbersPurchase`.
- `SipTrunk` gains `carrier` and `canBuyNumbers`, and there is a `NumberType`
  enum.


Cloned voices.

- `client.voices`: `list`, `create`, `retrieve`, `preview`, `update` and
  `delete`, with `Voice`, `VoiceProvider`, `VoiceSample`, `CreateVoice` and
  `UpdateVoice`. They need the new `ApiScope.voicesRead` and
  `ApiScope.voicesWrite`.
- `CreateVoice.files` sends the recordings as `multipart/form-data`;
  `CreateVoice.urls` sends public https links as JSON. A sample's media type
  is read from its first bytes, then from its file extension, when you do not
  give one. Making a clone charges a one-off fee and takes no idempotency key,
  so it is not retried on an ambiguous failure.
- `preview` returns the clip as a `Uint8List` of mp3.
- `UsageComponent.voiceClone`.
- `Transport` can send a `MultipartBody` and return bytes
  (`requestBytes`). `http_parser` is now a direct dependency; it was already
  there through `http`.

## 0.4.0 (2026-09-29)

Renamed from `wixzel_phone` to `wixzel_voice`, because the product is called
Wixzel Voice again. The API surface is unchanged.

- Depend on `wixzel_voice` and import
  `package:wixzel_voice/wixzel_voice.dart`.
- The client class is `WixzelVoice`. The old name, `WixzelPhone`, is kept as a
  deprecated typedef of the same class, so existing code only has to change
  its import.
- The default base URL (`defaultBaseUrl`) is now
  `https://api.voice.wixzel.com`. `https://api.phone.wixzel.com` keeps serving,
  so `wixzel_phone` 0.3.0 and earlier keep working without a change.
- Requests send `User-Agent: wixzel-voice/0.4.0` and
  `X-Wixzel-Client: wixzel-voice-dart/0.4.0`, and error messages the SDK raises
  itself begin `wixzel_voice:`.

## 0.3.0

Realtime: talk to an agent from a Flutter or Dart app, with no SIP trunk.

- `client.realtime.createSession()` with `CreateRealtimeSession` and
  `RealtimeSession` — server-side. Mints a one-minute, single-use client
  secret for `wss /v1/realtime`.
- `RealtimeConnection` — the protocol client, over `web_socket_channel`:
  `sendAudio`, a typed `events` stream (`RealtimeStarted`, `RealtimeAudio`,
  `RealtimeAudioClear`, `RealtimeTranscript`, `RealtimeWarning`,
  `RealtimeError`, `RealtimeEnded`), `end()` and the close code. Microphone and
  speaker stay with the app; `pcm16ToMulaw` and `mulawToPcm16` convert.
- `Call.channel` (`phone` or `web`).
- New dependency: `web_socket_channel`.

## 0.2.0

Eight operations the published 0.1.0 did not have, which is the whole reason
for a minor rather than a patch: 0.1.0 claimed to cover every `/v1` operation
and, as the API grew, stopped doing so.

- `client.webhooks` — `retrieve`, `update`, `rotateSecret`, `test` and
  `deliveries`, with `WebhookEvent`, `Webhook`, `UpdateWebhook`,
  `WebhookSecret` and `WebhookDelivery`. A singleton, so there is no `list`.
- `client.engines.languages()` and `client.engines.voices()`.
- `client.agents.testCall()`.

## 0.1.0

First release. Every `/v1` operation as a typed method, cursor pagination with `autoPaging()`, automatic idempotency keys on the money paths, retries on rate limits and transient failures, and a `WixzelException` carrying the API's `code`, `requestId` and `docUrl`.
