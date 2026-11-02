/**
 * The public types. Everything with a name in the OpenAPI document is
 * re-exported from the generated file; the handful of shapes the document
 * only describes inline (query parameters, the transcript, the engine list)
 * are derived from `paths` here so they cannot drift either.
 */

import type { components, paths } from './generated/openapi.js';

export type {
    Agent, AgentList,
    VoiceConfig, SttConfig, LlmConfig, TtsConfig, RealtimeConfig, TurnTaking,
    Lead, LeadList, CreateLead, UpdateLead, BulkCreateLeads, BulkLeadResult,
    Campaign, CampaignList, CreateCampaign,
    KnowledgeBase, KnowledgeBaseList, CreateKnowledgeBase, UpdateKnowledgeBase, KnowledgeBaseDraft, ImportKnowledgeBase,
    KnowledgeFile, KnowledgeFileList, AddKnowledgeFile,
    PhoneNumber, PhoneNumberList, CreatePhoneNumber, UpdatePhoneNumber,
    SipTrunk, SipTrunkList, CreateSipTrunk, UpdateSipTrunk, SipTrunkStatus, SipTrunkTest, SipLogEntry, SipLogList,
    NumberType, AvailablePhoneNumber, AvailablePhoneNumberList, CarrierNumber, CarrierNumberList,
    PurchasePhoneNumber, PurchasedPhoneNumber,
    Appointment, AppointmentList, CreateAppointment, UpdateAppointment,
    Call, CallDetail, CallList, CreateCall, CallError, TranscriptEntry, CallCaller,
    Caller, CallerList, UpdateCaller, CallerLocation, CallerPlatform,
    CreateRealtimeSession, RealtimeSession,
    Meeting, MeetingList, CreateMeeting, MeetingStatus, MeetingPlatform, MeetingIntegration, ConnectMeetingIntegration, SignedInBots,
    UsageEvent, UsageEventList, UsageSummary,
    Balance, LedgerEntry, LedgerEntryList, Topup, CreateTopup,
    ApiKey, ApiKeyList, CreateApiKey, CreatedApiKey,
    Webhook, UpdateWebhook, WebhookSecret, WebhookEvent, WebhookDelivery, WebhookDeliveryList, TestWebhook,
    McpServer, McpServerList, CreateMcpServer, UpdateMcpServer, McpServerTool, McpServerAuth, McpServerHeader, McpServerOAuthStart,
    Tool, ToolList, CreateTool, UpdateTool, ToolParameters, ToolHeader, TestTool, ToolTestResult,
    Voice, VoiceList, CreateVoice, CreateVoiceMultipart, UpdateVoice,
    WhatsAppAccount, WhatsAppAccountList, WhatsAppAccountSettings, CreateWhatsAppAccount, CreatedWhatsAppAccount, UpdateWhatsAppAccount,
    WhatsAppTemplate, WhatsAppTemplateList, SyncWhatsAppTemplates, CreateWhatsAppTemplate, WhatsAppTemplateSend,
    SendWhatsAppMessage, WhatsAppSendResult, WhatsAppMessage,
    WhatsAppConversation, WhatsAppConversationList, ScheduledWhatsAppMessage, ScheduledWhatsAppMessageList,
    AgentWhatsApp, UpdateAgentWhatsApp,
    AgentMascot, AgentMascotInput, UpdateAgentMascot, GenerateAgent, GenerateAgentMascot,
    MascotSpec, MascotSpecInput, MascotShape, MascotEyes, MascotEyesInput, MascotMouth, MascotPersonality,
    MascotSource, MascotSharing, UpdateMascotSharing, MascotError,
} from './generated/openapi.js';

// The spec gives `voice` as allOf [VoiceConfig, {type: object}], which the
// generator turns into `VoiceConfig & Record<string, never>`: a type nothing
// can satisfy. The API takes a plain VoiceConfig, so that is what these say.
type Schemas = components['schemas'];
export type CreateAgent = Omit<Schemas['CreateAgent'], 'voice'> & { voice: Schemas['VoiceConfig'] };
export type UpdateAgent = Omit<Schemas['UpdateAgent'], 'voice'> & { voice?: Schemas['VoiceConfig'] };

/** The error envelope the API returns on every failure. */
export type ApiErrorBody = components['schemas']['Error']['error'];
export type ErrorType = ApiErrorBody['type'];

/** The envelope every list endpoint returns. */
export interface ListResponse<T> {
    object: 'list';
    data: T[];
    has_more: boolean;
    next_cursor: string | null;
}

type Query<P extends keyof paths> = paths[P] extends { get: { parameters: { query?: infer Q } } }
    ? NonNullable<Q>
    : never;

export type PaginationQuery = Query<'/v1/agents'>;
export type CallListQuery = Query<'/v1/calls'>;
export type CallerListQuery = Query<'/v1/callers'>;
export type LeadListQuery = Query<'/v1/leads'>;
export type UsageEventsQuery = Query<'/v1/usage/events'>;
export type UsageSummaryQuery = Query<'/v1/usage/summary'>;
export type SipTrunkLogsQuery = Query<'/v1/sip-trunks/{id}/logs'>;
export type AvailableNumbersQuery = Query<'/v1/sip-trunks/{id}/available-numbers'>;
export type WebhookDeliveryQuery = Query<'/v1/webhook/deliveries'>;
export type WhatsAppTemplatesQuery = Query<'/v1/whatsapp/templates'>;
export type WhatsAppConversationsQuery = Query<'/v1/whatsapp/conversations'>;
export type ScheduledWhatsAppMessagesQuery = Query<'/v1/whatsapp/scheduled-messages'>;

export type CallStatus = NonNullable<CallListQuery['status']>;
export type CallDirection = NonNullable<CallListQuery['direction']>;
export type UsageComponent = NonNullable<UsageEventsQuery['component']>;

export type Transcript = paths['/v1/calls/{id}/transcript']['get']['responses'][200]['content']['application/json'];
export type TestCall = NonNullable<paths['/v1/agents/{id}/test-call']['post']['requestBody']>['content']['application/json'];

export type EngineList = paths['/v1/engines']['get']['responses'][200]['content']['application/json'];
export type Engine = EngineList['data'][number];

export type EngineLanguageList = paths['/v1/engines/{engine}/languages']['get']['responses'][200]['content']['application/json'];
export type EngineLanguage = EngineLanguageList['data'][number];
export type EngineVoiceList = paths['/v1/engines/{engine}/voices']['get']['responses'][200]['content']['application/json'];
export type EngineVoice = EngineVoiceList['data'][number];

export type Scope = components['schemas']['CreateApiKey']['scopes'][number];

export type VoicePreviewQuery = Query<'/v1/voices/{id}/preview'>;

/**
 * One recording for `voices.create`. A Blob or File is sent as it is; bare
 * bytes (a Node Buffer, a Uint8Array) are named and typed from their first
 * bytes. Give a `filename` when the format might not be recognised.
 */
export type VoiceSample =
    | Blob
    | Uint8Array
    | ArrayBuffer
    | { data: Blob | Uint8Array | ArrayBuffer; filename: string; contentType?: string };

// The generated type marks `provider` required because it has a default; the
// API fills it in, so it is optional here.
type CreateVoiceBody = components['schemas']['CreateVoice'];
type CreateVoiceFields = Omit<CreateVoiceBody, 'provider' | 'audio_urls'> & { provider?: CreateVoiceBody['provider'] };

/** Recordings as public https links, sent as JSON. */
export type CreateVoiceFromUrls = CreateVoiceFields & { audio_urls: string[] };
/** Recordings as files, sent as multipart/form-data. ElevenLabs takes 1 to 5; Sarvam takes 1. Up to 10 MB each. */
export type CreateVoiceFromFiles = CreateVoiceFields & { files: VoiceSample[] };
export type CreateVoiceParams = CreateVoiceFromUrls | CreateVoiceFromFiles;
