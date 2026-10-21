import '../models/whatsapp.dart';
import '../page.dart';
import '../transport.dart';

/// WhatsApp: connected numbers, their templates and chats, and sending.
///
/// Free text and files go only within 24 hours of the person's last message;
/// outside that window, send an approved template.
class WhatsApp {
  /// Binds the resource to a transport.
  const WhatsApp(this._transport);

  final Transport _transport;

  /// Lists connected numbers.
  Future<Page<WhatsAppAccount>> listAccounts(
          {int? limit, String? startingAfter, String? endingBefore}) =>
      _transport
          .list('/v1/whatsapp/accounts', WhatsAppAccount.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
      });

  /// Connects a number with your own Meta app's token.
  Future<WhatsAppAccount> createAccount(CreateWhatsAppAccount body) =>
      _transport.request(
          'POST', '/v1/whatsapp/accounts', WhatsAppAccount.fromJson,
          body: body.toJson());

  /// Fetches one.
  Future<WhatsAppAccount> retrieveAccount(String id) => _transport.request(
      'GET',
      '/v1/whatsapp/accounts/${Uri.encodeComponent(id)}',
      WhatsAppAccount.fromJson);

  /// Changes the answering agent or settings.
  Future<WhatsAppAccount> updateAccount(
          String id, UpdateWhatsAppAccount body) =>
      _transport.request(
          'PATCH',
          '/v1/whatsapp/accounts/${Uri.encodeComponent(id)}',
          WhatsAppAccount.fromJson,
          body: body.toJson());

  /// Disconnects one. Its chats kept in Wixzel Voice are deleted.
  Future<void> deleteAccount(String id) => _transport.requestVoid(
      'DELETE', '/v1/whatsapp/accounts/${Uri.encodeComponent(id)}');

  /// Reads the number from Meta again.
  Future<WhatsAppAccount> refreshAccount(String id) => _transport.request(
      'POST',
      '/v1/whatsapp/accounts/${Uri.encodeComponent(id)}/refresh',
      WhatsAppAccount.fromJson);

  /// A number's templates.
  Future<List<WhatsAppTemplate>> listTemplates(String accountId,
          {String? status}) =>
      _transport.request(
          'GET', '/v1/whatsapp/templates', (json) => _templates(json),
          query: {'account_id': accountId, 'status': status});

  /// Copies a number's templates from WhatsApp Manager now.
  Future<List<WhatsAppTemplate>> syncTemplates(String accountId) =>
      _transport.request(
          'POST', '/v1/whatsapp/templates/sync', (json) => _templates(json),
          body: {'account_id': accountId});

  /// Writes a template and submits it to Meta for review; it starts PENDING.
  Future<WhatsAppTemplate> createTemplate(CreateWhatsAppTemplate body) =>
      _transport.request('POST', '/v1/whatsapp/templates',
          (json) => WhatsAppTemplate.fromJson(json),
          body: body.toJson());

  /// Deletes one template from WhatsApp Manager and from Wixzel Voice.
  Future<void> deleteTemplate(String id) => _transport.requestVoid(
      'DELETE', '/v1/whatsapp/templates/${Uri.encodeComponent(id)}');

  /// Sends one message now, or later. Charges the message fee.
  Future<WhatsAppSendResult> send(SendWhatsAppMessage body,
          {String? idempotencyKey}) =>
      _transport.request(
          'POST', '/v1/whatsapp/messages', WhatsAppSendResult.fromJson,
          body: body.toJson(),
          idempotencyKey: idempotencyKey,
          idempotent: true);

  /// Lists chats, newest first.
  Future<Page<WhatsAppConversation>> listConversations(
          {int? limit,
          String? startingAfter,
          String? accountId,
          String? agentId,
          String? status}) =>
      _transport.list(
          '/v1/whatsapp/conversations', WhatsAppConversation.fromJson,
          query: {
            'limit': limit,
            'starting_after': startingAfter,
            'account_id': accountId,
            'agent_id': agentId,
            'status': status,
          });

  /// One chat with its messages.
  Future<WhatsAppConversation> retrieveConversation(String id) =>
      _transport.request(
          'GET',
          '/v1/whatsapp/conversations/${Uri.encodeComponent(id)}',
          WhatsAppConversation.fromJson);

  /// Lists scheduled sends.
  Future<Page<ScheduledWhatsAppMessage>> listScheduled(
          {int? limit,
          String? startingAfter,
          String? accountId,
          String? status}) =>
      _transport.list(
          '/v1/whatsapp/scheduled-messages', ScheduledWhatsAppMessage.fromJson,
          query: {
            'limit': limit,
            'starting_after': startingAfter,
            'account_id': accountId,
            'status': status,
          });

  /// Cancels a scheduled send that has not gone.
  Future<void> cancelScheduled(String id) => _transport.requestVoid(
      'DELETE', '/v1/whatsapp/scheduled-messages/${Uri.encodeComponent(id)}');
}

List<WhatsAppTemplate> _templates(Map<String, dynamic> json) => [
      for (final item in (json['data'] as List? ?? const []))
        if (item is Map<String, dynamic>) WhatsAppTemplate.fromJson(item),
    ];
