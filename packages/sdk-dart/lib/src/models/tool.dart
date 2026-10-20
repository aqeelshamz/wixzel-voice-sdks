import '../json.dart';

/// Where a webhook tool sends the agent's arguments.
class ToolWebhook {
  /// Builds the webhook settings of a tool record.
  const ToolWebhook(
      {required this.url,
      required this.method,
      required this.headerNames,
      required this.timeoutMs});

  /// Parses the API's shape.
  factory ToolWebhook.fromJson(Json json) => ToolWebhook(
        url: readString(json, 'url'),
        method: readString(json, 'method'),
        headerNames: readStringList(json, 'header_names'),
        timeoutMs: readInt(json, 'timeout_ms', fallback: 10000),
      );

  /// Your endpoint.
  final String url;

  /// GET, POST, PUT, PATCH or DELETE.
  final String method;

  /// The names of the stored headers. Their values are never returned.
  final List<String> headerNames;

  /// How long the agent waits for the answer.
  final int timeoutMs;
}

/// How a client tool runs in the caller's app.
class ToolClient {
  /// Builds the client settings of a tool record.
  const ToolClient({required this.waitForResult, required this.timeoutMs});

  /// Parses the API's shape.
  factory ToolClient.fromJson(Json json) => ToolClient(
        waitForResult: readBool(json, 'wait_for_result', fallback: true),
        timeoutMs: readInt(json, 'timeout_ms', fallback: 10000),
      );

  /// Whether the agent waits for the app's answer.
  final bool waitForResult;

  /// How long it waits.
  final int timeoutMs;
}

/// One of your own tools: an action an agent can take during a call.
class Tool {
  /// Builds a tool record.
  const Tool({
    required this.id,
    required this.name,
    required this.description,
    required this.type,
    required this.parameters,
    required this.createdAt,
    this.webhook,
    this.client,
    this.updatedAt,
  });

  /// Parses the API's shape.
  factory Tool.fromJson(Json json) => Tool(
        id: readString(json, 'id'),
        name: readString(json, 'name'),
        description: readString(json, 'description'),
        type: readString(json, 'type'),
        parameters: readMap(json, 'parameters') ?? const {},
        webhook: readObject(json, 'webhook', ToolWebhook.fromJson),
        client: readObject(json, 'client', ToolClient.fromJson),
        createdAt: readDateTimeRequired(json, 'created_at'),
        updatedAt: readDateTime(json, 'updated_at'),
      );

  /// The tool's id.
  final String id;

  /// What the agent calls it.
  final String name;

  /// What it does and when to use it, for the agent.
  final String description;

  /// `webhook` or `client`.
  final String type;

  /// What the agent passes, as a JSON Schema object.
  final Map<String, dynamic> parameters;

  /// For a webhook tool.
  final ToolWebhook? webhook;

  /// For a client tool.
  final ToolClient? client;

  /// When it was created. UTC.
  final DateTime createdAt;

  /// When it last changed. UTC.
  final DateTime? updatedAt;
}

/// A header a webhook tool sends, such as an API key.
class ToolHeader {
  /// Builds a header. Leave [value] out on update to keep the stored one.
  const ToolHeader({required this.name, this.value});

  /// The header's name.
  final String name;

  /// Write-only; never returned.
  final String? value;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({'name': name, 'value': value});
}

/// The body of `tools.create`.
class CreateTool {
  /// A webhook tool: the agent's arguments go to [url].
  const CreateTool.webhook({
    required this.name,
    required this.description,
    required String this.url,
    this.parameters,
    this.method = 'POST',
    this.headers,
    this.timeoutMs,
  })  : type = 'webhook',
        waitForResult = null;

  /// A client tool: the caller's app runs it.
  const CreateTool.client({
    required this.name,
    required this.description,
    this.parameters,
    this.waitForResult,
    this.timeoutMs,
  })  : type = 'client',
        url = null,
        method = null,
        headers = null;

  /// What the agent calls it.
  final String name;

  /// What it does and when to use it.
  final String description;

  /// `webhook` or `client`.
  final String type;

  /// What the agent passes, as a JSON Schema object.
  final Map<String, dynamic>? parameters;

  /// Webhook only: your endpoint.
  final String? url;

  /// Webhook only: GET, POST, PUT, PATCH or DELETE.
  final String? method;

  /// Webhook only: headers to send.
  final List<ToolHeader>? headers;

  /// Client only: wait for the app's answer.
  final bool? waitForResult;

  /// How long the agent waits, 1000 to 30000.
  final int? timeoutMs;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'name': name,
        'description': description,
        'type': type,
        'parameters': parameters,
        if (type == 'webhook')
          'webhook': omitNulls({
            'url': url,
            'method': method,
            'headers': headers?.map((h) => h.toJson()).toList(),
            'timeout_ms': timeoutMs,
          }),
        if (type == 'client')
          'client': omitNulls({
            'wait_for_result': waitForResult,
            'timeout_ms': timeoutMs,
          }),
      });
}

/// The body of `tools.update`. Only the fields you set are changed.
class UpdateTool {
  /// Builds a partial update.
  const UpdateTool({
    this.name,
    this.description,
    this.parameters,
    this.url,
    this.method,
    this.headers,
    this.waitForResult,
    this.timeoutMs,
    this.isClient = false,
  });

  /// What the agent calls it.
  final String? name;

  /// What it does and when to use it.
  final String? description;

  /// What the agent passes.
  final Map<String, dynamic>? parameters;

  /// Webhook only.
  final String? url;

  /// Webhook only.
  final String? method;

  /// Webhook only. Replaces the list.
  final List<ToolHeader>? headers;

  /// Client only.
  final bool? waitForResult;

  /// The timeout, for either kind; set [isClient] for a client tool.
  final int? timeoutMs;

  /// Whether [timeoutMs] is for a client tool.
  final bool isClient;

  /// The API's shape, without the nulls.
  Json toJson() {
    final webhook = omitNulls({
      'url': url,
      'method': method,
      'headers': headers?.map((h) => h.toJson()).toList(),
      if (!isClient) 'timeout_ms': timeoutMs,
    });
    final client = omitNulls({
      'wait_for_result': waitForResult,
      if (isClient) 'timeout_ms': timeoutMs,
    });
    return omitNulls({
      'name': name,
      'description': description,
      'parameters': parameters,
      'webhook': webhook.isEmpty ? null : webhook,
      'client': client.isEmpty ? null : client,
    });
  }
}

/// What a test run of a webhook tool did.
class ToolTestResult {
  /// Builds a test result.
  const ToolTestResult(
      {required this.ok,
      required this.durationMs,
      required this.output,
      this.status});

  /// Parses the API's shape.
  factory ToolTestResult.fromJson(Json json) => ToolTestResult(
        ok: readBool(json, 'ok'),
        status: readIntOrNull(json, 'status'),
        durationMs: readInt(json, 'duration_ms'),
        output: readString(json, 'output'),
      );

  /// Whether your endpoint answered with success.
  final bool ok;

  /// Its HTTP status, or null when it did not answer.
  final int? status;

  /// How long it took.
  final int durationMs;

  /// What the agent would hear back.
  final String output;
}
