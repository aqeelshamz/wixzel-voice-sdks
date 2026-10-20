import '../json.dart';

/// A tool an MCP server offers, and whether agents may call it.
class McpServerTool {
  /// Builds a tool record.
  const McpServerTool({
    required this.name,
    required this.description,
    required this.readOnly,
    required this.destructive,
    required this.enabled,
    this.title,
    this.inputSchema,
  });

  /// Parses the API's shape.
  factory McpServerTool.fromJson(Json json) => McpServerTool(
        name: readString(json, 'name'),
        title: readStringOrNull(json, 'title'),
        description: readString(json, 'description'),
        inputSchema: readMap(json, 'input_schema'),
        readOnly: readBool(json, 'read_only'),
        destructive: readBool(json, 'destructive'),
        enabled: readBool(json, 'enabled'),
      );

  /// The tool's name on the server.
  final String name;

  /// A human-readable title, if the server gave one.
  final String? title;

  /// What the tool does, as the server describes it.
  final String description;

  /// The JSON Schema of its arguments.
  final Map<String, dynamic>? inputSchema;

  /// The server says it changes nothing.
  final bool readOnly;

  /// The server says it may delete or overwrite data.
  final bool destructive;

  /// Whether agents may call it.
  final bool enabled;
}

/// How an MCP server is authenticated, as the API reports it. Secrets are
/// never returned.
class McpServerAuthInfo {
  /// Builds an auth summary.
  const McpServerAuthInfo({
    required this.type,
    required this.headerNames,
    this.oauthClientId,
    this.oauthScope,
    this.oauthConnected = false,
    this.oauthConnectedAt,
  });

  /// Parses the API's shape.
  factory McpServerAuthInfo.fromJson(Json json) {
    final oauth = readMap(json, 'oauth');
    return McpServerAuthInfo(
      type: readString(json, 'type'),
      headerNames: readStringList(json, 'header_names'),
      oauthClientId:
          oauth == null ? null : readStringOrNull(oauth, 'client_id'),
      oauthScope: oauth == null ? null : readStringOrNull(oauth, 'scope'),
      oauthConnected: oauth == null ? false : readBool(oauth, 'connected'),
      oauthConnectedAt:
          oauth == null ? null : readDateTime(oauth, 'connected_at'),
    );
  }

  /// `none`, `headers` or `oauth`.
  final String type;

  /// The names of the stored headers.
  final List<String> headerNames;

  /// A client id you supplied, for an OAuth server.
  final String? oauthClientId;

  /// The scopes asked for, for an OAuth server.
  final String? oauthScope;

  /// Whether an OAuth server has been signed in to.
  final bool oauthConnected;

  /// When it was signed in to. UTC.
  final DateTime? oauthConnectedAt;
}

/// Another app's MCP server, whose tools agents can use during calls.
class McpServer {
  /// Builds an MCP server record.
  const McpServer({
    required this.id,
    required this.name,
    required this.url,
    required this.transport,
    required this.auth,
    required this.status,
    required this.tools,
    required this.createdAt,
    this.lastError,
    this.serverName,
    this.serverVersion,
    this.toolsRefreshedAt,
  });

  /// Parses the API's shape.
  factory McpServer.fromJson(Json json) {
    final info = readMap(json, 'server_info');
    return McpServer(
      id: readString(json, 'id'),
      name: readString(json, 'name'),
      url: readString(json, 'url'),
      transport: readString(json, 'transport'),
      auth: readObject(json, 'auth', McpServerAuthInfo.fromJson) ??
          const McpServerAuthInfo(type: 'none', headerNames: []),
      status: readString(json, 'status'),
      lastError: readStringOrNull(json, 'last_error'),
      serverName: info == null ? null : readStringOrNull(info, 'name'),
      serverVersion: info == null ? null : readStringOrNull(info, 'version'),
      tools: readList(json, 'tools', McpServerTool.fromJson),
      toolsRefreshedAt: readDateTime(json, 'tools_refreshed_at'),
      createdAt: readDateTimeRequired(json, 'created_at'),
    );
  }

  /// The server's id.
  final String id;

  /// The app's name, as agents are told it.
  final String name;

  /// The remote MCP endpoint.
  final String url;

  /// `auto`, `streamable_http` or `sse`.
  final String transport;

  /// How it is authenticated.
  final McpServerAuthInfo auth;

  /// `pending`, `ready`, `needs_auth` or `error`. Agents only use `ready` servers.
  final String status;

  /// Why it is not ready, if it is not.
  final String? lastError;

  /// The name the server reports for itself.
  final String? serverName;

  /// The version the server reports.
  final String? serverVersion;

  /// Every tool it offers.
  final List<McpServerTool> tools;

  /// When the tools were last read. UTC.
  final DateTime? toolsRefreshedAt;

  /// When it was added. UTC.
  final DateTime createdAt;
}

/// A header sent to an MCP server. The value is write-only.
class McpServerHeader {
  /// Builds a header. On update, leave [value] null to keep the stored one.
  const McpServerHeader({required this.name, this.value});

  /// The header's name, e.g. `Authorization`.
  final String name;

  /// Its value. Never returned by the API.
  final String? value;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({'name': name, 'value': value});
}

/// How to authenticate to an MCP server. Replaced as a whole when sent.
class McpServerAuth {
  /// Builds an auth configuration.
  const McpServerAuth({
    required this.type,
    this.headers,
    this.clientId,
    this.clientSecret,
    this.scope,
  });

  /// `none`, `headers` or `oauth`.
  final String type;

  /// For `headers`.
  final List<McpServerHeader>? headers;

  /// For `oauth`, only when the server does not allow dynamic registration.
  final String? clientId;

  /// For `oauth`, with [clientId]. Write-only.
  final String? clientSecret;

  /// For `oauth`, the scopes to ask for.
  final String? scope;

  /// The API's shape, without the nulls.
  Json toJson() {
    final oauth = omitNulls({
      'client_id': clientId,
      'client_secret': clientSecret,
      'scope': scope,
    });
    return omitNulls({
      'type': type,
      'headers': headers?.map((h) => h.toJson()).toList(),
      'oauth': oauth.isEmpty ? null : oauth,
    });
  }
}

/// The body of `mcpServers.create`.
class CreateMcpServer {
  /// Builds a create request.
  const CreateMcpServer({
    required this.name,
    required this.url,
    this.transport,
    this.auth,
    this.enabledTools,
  });

  /// The app's name, as a caller would say it.
  final String name;

  /// The remote MCP endpoint.
  final String url;

  /// `auto` (the default), `streamable_http` or `sse`.
  final String? transport;

  /// How to authenticate.
  final McpServerAuth? auth;

  /// The tools agents may call. When never set, only read-only tools are enabled.
  final List<String>? enabledTools;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'name': name,
        'url': url,
        'transport': transport,
        'auth': auth?.toJson(),
        'enabled_tools': enabledTools,
      });
}

/// The body of `mcpServers.update`. Only the fields you set are changed.
class UpdateMcpServer {
  /// Builds a partial update.
  const UpdateMcpServer({
    this.name,
    this.url,
    this.transport,
    this.auth,
    this.enabledTools,
  });

  /// The app's name.
  final String? name;

  /// The remote MCP endpoint.
  final String? url;

  /// `auto`, `streamable_http` or `sse`.
  final String? transport;

  /// How to authenticate. Replaces the whole configuration.
  final McpServerAuth? auth;

  /// The tools agents may call. Replaces the whole list.
  final List<String>? enabledTools;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'name': name,
        'url': url,
        'transport': transport,
        'auth': auth?.toJson(),
        'enabled_tools': enabledTools,
      });
}

/// Where to sign in to an OAuth MCP server.
class McpServerOAuthStart {
  /// Builds a sign-in link record.
  const McpServerOAuthStart({
    required this.authorizationUrl,
    required this.redirectUri,
    required this.expiresAt,
  });

  /// Parses the API's shape.
  factory McpServerOAuthStart.fromJson(Json json) => McpServerOAuthStart(
        authorizationUrl: readString(json, 'authorization_url'),
        redirectUri: readString(json, 'redirect_uri'),
        expiresAt: readDateTimeRequired(json, 'expires_at'),
      );

  /// Open this in a browser and sign in.
  final String authorizationUrl;

  /// Where the provider sends the browser back to.
  final String redirectUri;

  /// When the link stops working. UTC.
  final DateTime expiresAt;
}
