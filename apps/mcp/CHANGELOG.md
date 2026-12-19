# Changelog

## 1.0.0

For the new Wixzel Voice, which runs on your own server (version 17 or later). The hosted service the 0.x versions used has closed.

- A small bridge to the MCP server built into your own server. The tools come from there, so they always match its version.
- `WIXZEL_API_BASE_URL` is required: your server's address. `WIXZEL_API_KEY` takes a key that starts with `vk_`.
- `--toolsets` and `--readonly` offer an app fewer tools.
- Removed: `--http`. Your server has that built in, at `/api/mcp`.
- No dependencies, so it starts faster.

## 0.12.0 (2026-11-02)

- Tools that change, cancel or spend now set `destructiveHint: true`: every `update_*` and `rotate_*` tool, `hangup_call`, `pause_campaign`, `leave_meeting`, `update_caller`, `create_phone_number`, and the eight that place calls, send messages or charge. Claude and other clients ask before each of these. Read-only and add-only tools are unchanged.
- The hosted server also answers at `/claude/mcp`, the address for Claude's connector directory. It serves every tool except voice cloning (`list_voices`, `get_voice`, `preview_voice`, `create_voice_clone`, `update_voice`, `delete_voice`) and `create_topup`, and its guide and error hints point to the console for credit. `/mcp` keeps the full set.
- The out-of-credit hint no longer suggests `create_topup` where that tool is not registered (self-host, and `/claude/mcp`).

## 0.11.0 (2026-10-24)

- `connect_meeting_integration` takes `signed_in_bots`, and `api_key` may be left out to keep the stored key; `join_meeting` takes `signed_in`.

## 0.10.0 (2026-10-22)

Meetings.

- `connect_meeting_integration`, `get_meeting_integration` and
  `delete_meeting_integration` store the user's own Attendee account.
- `join_meeting` sends an agent into a Zoom, Google Meet or Teams meeting;
  `list_meetings`, `get_meeting` and `leave_meeting` follow and end it.

## 0.9.1 (2026-10-22)

The 0.9.0 release, published again: 0.9.0 was staged on npm and never went
live, and npm does not reuse a version number. No code changes.

## 0.9.0 (2026-10-21)

WhatsApp: business numbers, their chats, and sending messages.

- `list_whatsapp_accounts`, `get_whatsapp_account`, `create_whatsapp_account`,
  `update_whatsapp_account`, `delete_whatsapp_account` and
  `refresh_whatsapp_account` manage the WhatsApp numbers connected to the
  account. `create_whatsapp_account` connects a number from the user's own
  Meta app; the console's Connect WhatsApp is easier for most people.
  `update_whatsapp_account` sets `inbound_agent_id`, the agent that answers
  the number's chats.
- `list_whatsapp_templates` and `sync_whatsapp_templates` read the number's
  message templates from WhatsApp Manager.
- `create_whatsapp_template` writes a template and submits it to Meta for
  review; `delete_whatsapp_template` removes one.
- `send_whatsapp_message` sends text, a knowledge-base file or an approved
  template, now or later with `send_at`. It messages a real person and
  charges the WhatsApp message fee, so it is annotated as spending.
- `list_whatsapp_conversations` and `get_whatsapp_conversation` read the chats
  agents have had; `list_whatsapp_scheduled_messages` and
  `cancel_whatsapp_scheduled_message` manage reminders and follow-ups.
- `create_agent` and `update_agent` take `whatsapp`: the number the agent
  sends from on calls, its WhatsApp tools, and its templates.
- `add_knowledge_file` takes `description`, and accepts images and videos
  for agents to send on WhatsApp.
- New scopes `whatsapp:read` and `whatsapp:write`.

## 0.8.0 (2026-10-21)

Callers: who called the account's agents, and the blocklist.

- `list_callers` lists who has called the account's agents, one record per
  person per agent, with `agent_id` and `blocked` filters. `blocked: true`
  gives an agent's blocklist.
- `get_caller` fetches one caller: their name and contact, how those were
  learned, where and on what they last called from, and how many calls
  they made.
- `update_caller` blocks or unblocks a caller. Blocking stops that person
  calling the agent from its share link, its website widget, the app, or
  by phone. `blocked: false` lets them call again.
- `list_calls` takes `caller_id`, and calls carry `caller` (who called)
  for inbound calls and calls through an agent's mascot.
- The caller tools use the `calls:read` and `calls:write` scopes.

## 0.7.0 (2026-10-21)

Mascots are part of agents. This is a breaking change.

Every agent now has exactly one mascot, shown in its `mascot` field. The
separate mascot API is gone, so its tools are gone too.

- Removed `list_mascots`, `get_mascot`, `generate_mascot`, `create_mascot`,
  `update_mascot`, `delete_mascot`, `give_mascot_agent` and
  `rotate_mascot_share_id`, and the `mascots:read` and `mascots:write`
  scopes. Mascot tools now need `agents:write`.
- `generate_agent` builds an agent from a website, a description, or both,
  waits up to 90 seconds for its mascot, and returns the agent.
- `update_agent_mascot` replaces a mascot's spec or changes its welcome
  message. Sharing is still turned on in the console.
- `generate_agent_mascot` gives an agent's mascot a new look and waits for
  it the same way.
- `rotate_agent_mascot_share_id` gives a mascot a new share link.
- `create_agent` takes an optional `mascot` with `spec` and
  `welcome_message`. Without it the agent gets the default green Wixzel
  mascot.
- `delete_agent` deletes the agent's mascot too.

## 0.6.0 (2026-10-20)

Agents can give a business a mascot, wire their own tools in, and teach an
agent from documents.

- Mascots: `list_mascots`, `get_mascot`, `generate_mascot` (from a website,
  a description, or nothing), `create_mascot`, `update_mascot`,
  `delete_mascot`, `give_mascot_agent` and `rotate_mascot_share_id`.
- Tools: `list_tools`, `get_tool`, `create_tool`, `update_tool`,
  `delete_tool` and `test_tool`, for webhook tools an agent calls mid-call
  and client tools a caller's app runs.
- Knowledge: `import_knowledge_base` and `import_knowledge_file` draft a
  knowledge base from a website or a document without saving it, and
  `list_knowledge_files`, `add_knowledge_file`, `get_knowledge_file` and
  `delete_knowledge_file` manage the documents agents search during calls.

## 0.5.0 (2026-10-09)

Agents can find and buy phone numbers on the user's carrier account.

- `list_carrier_numbers` lists the numbers on the carrier account behind a
  trunk connected in one step, and `search_available_numbers` finds numbers
  the carrier will sell, with its prices. Both only read.
- `purchase_phone_number` buys one on the user's own carrier account, billed
  by the carrier. It is annotated as a spend, and its description tells the
  model to confirm the number and price with the user first. It needs the new
  `phone_numbers:purchase` scope, which a connected AI client only gets when
  the user ticks it.
- `create_phone_number` on a carrier-connected trunk now also points the
  number at Wixzel Voice at the carrier.


Agents can now use other apps' MCP servers during a call.

- Seven new tools manage them: `list_mcp_servers`, `get_mcp_server`,
  `create_mcp_server`, `update_mcp_server`, `delete_mcp_server`,
  `refresh_mcp_server` and `connect_mcp_server_oauth`. They need the new
  `mcp_servers:read` and `mcp_servers:write` scopes.
- `create_agent` and `update_agent` take `mcp_server_ids`, the servers whose
  enabled tools the agent may use during calls.

Agents can speak in a cloned voice.

- Six new tools manage cloned voices: `list_voices`, `get_voice`,
  `preview_voice`, `create_voice_clone`, `update_voice` and `delete_voice`.
  They need the new `voices:read` and `voices:write` scopes. Put a voice's
  `provider_voice_id` in an agent's `voice.tts.voice`.
- `create_voice_clone` charges a one-off fee ($1.00 on the hosted service), so
  it is annotated as a spend, and its description tells the model to confirm
  with the user first and to set `consent` only once the user has said the
  voice is theirs or the speaker agreed. It takes the recordings as
  `audio_urls`, public https links: an MCP client cannot upload files, so a
  file on disk goes through the dashboard or the SDKs. It takes no
  idempotency key, because the API does not honour one on this endpoint.
- `preview_voice` returns the clip as MCP audio content (`audio/mpeg`), with a
  line of text for clients that cannot play it.
- `list_usage_events` accepts `voice_clone` as a component.

## 0.4.0 (2026-09-29)

Renamed from `wixzel-phone-mcp` to `wixzel-voice-mcp`, because the product is
called Wixzel Voice again. The tools and prompts are unchanged.

- Install and run `wixzel-voice-mcp` (`npx -y wixzel-voice-mcp`); the binary is
  `wixzel-voice-mcp` too. The server advertises itself as `wixzel-voice`, and
  the examples add it under that name, so its prompts appear as
  `/mcp__wixzel-voice__quickstart`. A connection already added as
  `wixzel-phone` keeps the name it was given.
- The default API base URL is now `https://api.voice.wixzel.com`, and the
  hosted server is `https://mcp.voice.wixzel.com/mcp`.
  `https://api.phone.wixzel.com` and `https://mcp.phone.wixzel.com/mcp` keep
  serving, so `wixzel-phone-mcp` 0.3.0 and earlier, and connectors added with
  the old address, keep working without a change.
- In HTTP mode on the hosted names, the protected-resource metadata and the
  `401` challenge name the host the client connected to. MCP clients refuse
  metadata for another origin, so this is what keeps a connector added as
  `mcp.phone.wixzel.com` able to sign in again.
- Requests send `User-Agent: wixzel-voice-mcp/0.4.0`. It said `0.2.1` through
  the 0.3.0 release; it now follows the package version.
- The operating guide the server sends as its instructions describes Wixzel
  Voice as the API and MCP server people build agents with, not as the agents.
- Carries what the official MCP Registry needs to list it as
  `com.wixzel/voice`: `mcpName` in `package.json`, and `server.json` in the
  source.

## 0.3.0

`create_realtime_session`: mint a one-minute, single-use client secret so a
web page or app can talk to an agent over `wss /v1/realtime`, with no SIP
trunk. Annotated as a write, not a spend — minting charges nothing; the
session bills when a client connects. 65 tools.

## 0.2.2

Five webhook tools: `get_webhook`, `update_webhook`, `rotate_webhook_secret`,
`test_webhook` and `list_webhook_deliveries`. The `webhooks:read` and
`webhooks:write` scopes were already in the scope list and reached nothing;
they now reach a real resource. 64 tools.

`test_webhook` is annotated as reaching the outside world — it POSTs to a
third-party endpoint — but it spends no credit.

## 0.2.1

Point `repository` at the public mirror, github.com/aqeelshamz/wixzel-phone-sdks. The 0.2.0 metadata named the private monorepo, so the link on the npm page did not resolve. No code changes.

## 0.2.0

Moved into the monorepo, added Streamable HTTP mode with OAuth discovery, protected-resource metadata and a token probe.

## 0.1.0

First release: 56 tools, three prompts, two resources, over stdio.
