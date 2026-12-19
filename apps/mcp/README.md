# wixzel-voice-mcp

Connects Claude, Cursor and other AI apps to your own [Wixzel Voice](https://voice.wixzel.com) server. Then ask in plain words: make an agent, call somebody, start a campaign, or read yesterday's transcripts.

> **1.0 works with Wixzel Voice 17 or later, installed on your own server.** Versions up to 0.12 were for the earlier hosted service, which has closed.

## Do you need this?

Your server has an MCP server built in, at `https://your-domain.com/api/mcp`. If your app can connect to an address, use that: it signs you in, and there is nothing to install. [How to add it](https://docs.voice.wixzel.com/mcp-server)

Use this package when your app:

- only starts local programs, or
- cannot reach your server over the internet, as with Claude Desktop and a server on your own network.

## Set it up

Make a key under **Developers** in your dashboard, and add this to your app's MCP settings. In Claude Desktop that is **Settings → Developer → Edit Config**.

```json
{
  "mcpServers": {
    "wixzel-voice": {
      "command": "npx",
      "args": ["-y", "wixzel-voice-mcp"],
      "env": {
        "WIXZEL_API_BASE_URL": "https://your-domain.com",
        "WIXZEL_API_KEY": "vk_..."
      }
    }
  }
}
```

Claude Code:

```bash
claude mcp add wixzel-voice -e WIXZEL_API_BASE_URL=https://your-domain.com -e WIXZEL_API_KEY=vk_... -- npx -y wixzel-voice-mcp
```

It needs Node 20.3 or newer.

The app can do what the key allows. With a key that can write, it can call people and spend money on your provider accounts, so keep your app's own confirmation switched on. For looking only, make a read-only key.

## Fewer tools

There are more than 70 tools, and an app works better with only those it needs. Add to `args`:

| | |
| --- | --- |
| `"--readonly"` | Only tools that look and change nothing |
| `"--toolsets", "calls,leads"` | Only these groups: `account`, `agents`, `calls`, `leads`, `campaigns`, `appointments`, `knowledge`, `telephony`, `tools`, `meetings`, `whatsapp`, `webhooks`, `platform` |

## How it works

It is a small bridge with no dependencies. Messages from the app go to your server, and the answers come back. The tools come from your server, so they always match its version, and nothing is sent anywhere else.

## Licence

MIT
