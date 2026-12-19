# Wixzel Voice packages

Source for the packages of [Wixzel Voice](https://voice.wixzel.com): AI agents that make and answer phone calls, on your own server.

| Package | What it is | Source |
| --- | --- | --- |
| [`wixzel-voice`](https://www.npmjs.com/package/wixzel-voice) | TypeScript and JavaScript client for the API | [`packages/sdk-ts`](packages/sdk-ts) |
| [`wixzel-voice-mcp`](https://www.npmjs.com/package/wixzel-voice-mcp) | Connects AI apps that only start local programs | [`apps/mcp`](apps/mcp) |

From 1.0 they work with Wixzel Voice 17 or later, on your own server. The 0.x versions were for the earlier hosted service, which has closed. The Dart package in [`packages/sdk-dart`](packages/sdk-dart) is still for that service, so it does not work with the new version.

- Documentation: [docs.voice.wixzel.com](https://docs.voice.wixzel.com/sdk)
- Using an AI app? Your server has an [MCP server](https://docs.voice.wixzel.com/mcp-server) built in, so you may not need a package.

## Run the tests

```bash
npm install
npm run build
npm test
```

The packages are made next to the API they use, in a private repository, and copied here for each release. `packages/sdk-ts/src/api.ts` is generated there from the API itself. Issues and pull requests are welcome here.

## Licence

MIT. Wixzel Voice itself has its own licence.
