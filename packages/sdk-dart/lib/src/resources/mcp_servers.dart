import '../models/mcp_server.dart';
import '../page.dart';
import '../transport.dart';

/// MCP servers: other apps' tools, for agents to use while on a call.
class McpServers {
  /// Binds the resource to a transport.
  const McpServers(this._transport);

  final Transport _transport;

  /// Lists MCP servers.
  Future<Page<McpServer>> list(
          {int? limit, String? startingAfter, String? endingBefore}) =>
      _transport.list('/v1/mcp-servers', McpServer.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
      });

  /// Connects one, and reads its tools before answering.
  Future<McpServer> create(CreateMcpServer body) =>
      _transport.request('POST', '/v1/mcp-servers', McpServer.fromJson,
          body: body.toJson());

  /// Fetches one.
  Future<McpServer> retrieve(String id) => _transport.request(
      'GET', '/v1/mcp-servers/${Uri.encodeComponent(id)}', McpServer.fromJson);

  /// Changes one. Only the fields you set are changed.
  Future<McpServer> update(String id, UpdateMcpServer body) =>
      _transport.request('PATCH', '/v1/mcp-servers/${Uri.encodeComponent(id)}',
          McpServer.fromJson,
          body: body.toJson());

  /// Disconnects one. Agents using it lose its tools.
  Future<void> delete(String id) => _transport.requestVoid(
      'DELETE', '/v1/mcp-servers/${Uri.encodeComponent(id)}');

  /// Reads its tools again. `status` and `lastError` say whether it was reachable.
  Future<McpServer> refresh(String id) => _transport.request('POST',
      '/v1/mcp-servers/${Uri.encodeComponent(id)}/refresh', McpServer.fromJson);

  /// Begins signing in to an OAuth server. Open the URL it returns.
  Future<McpServerOAuthStart> startOAuth(String id) => _transport.request(
      'POST',
      '/v1/mcp-servers/${Uri.encodeComponent(id)}/oauth/start',
      McpServerOAuthStart.fromJson);
}
