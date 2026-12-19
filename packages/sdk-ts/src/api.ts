// Made by scripts/generate.mjs from the API itself. Do not edit by hand.
import type { Http, List, RequestOptions } from './http.js';

/** The account an API key belongs to, what its plan allows and what is set up. */
export interface Account {
    /** Account id. */
    id: string;
    /** Name. */
    name: string;
    /** Email address. */
    email: string;
    /** IANA time zone that opening hours are read in, such as Europe/London. */
    timeZone: string;
    /** Current plan. */
    plan: {
        /** Plan name. Null without a plan (trial). */
        name: string | null;
        /** active, inactive, canceled or trialing. Creating things and placing calls needs active. */
        status: string;
        /** When the plan ends. */
        expiresAt: string | null;
    };
    /** What the plan allows. */
    limits: {
        /** Allowed. Null is unlimited. */
        agents: number | null;
        /** Allowed. Null is unlimited. */
        campaigns: number | null;
        /** Allowed. Null is unlimited. */
        leads: number | null;
        /** Allowed. Null is unlimited. */
        callsPerMonth: number | null;
        /** Allowed. Null is unlimited. */
        tools: number | null;
        /** Allowed. Null is unlimited. */
        connectedApps: number | null;
        /** Allowed. Null is unlimited. */
        whatsappNumbers: number | null;
        /** Allowed. Null is unlimited. */
        whatsappMessagesPerMonth: number | null;
    };
    /** What is used. */
    usage: {
        /** In use now. */
        agents: number;
        /** In use now. */
        campaigns: number;
        /** In use now. */
        leads: number;
        /** Used this calendar month. */
        callsPerMonth: number;
        /** In use now. */
        tools: number;
        /** In use now. */
        connectedApps: number;
        /** In use now. */
        whatsappNumbers: number;
        /** Used this calendar month. */
        whatsappMessagesPerMonth: number;
    };
    /** Features of the plan. */
    features: {
        /** Meetings are in the plan. */
        meetings: boolean;
        /** WhatsApp is in the plan. */
        whatsapp: boolean;
    };
    /** Provider keys saved in Settings. Keys themselves are never returned. */
    providers: {
        /** A key is saved. */
        twilio: boolean;
        /** A key is saved. */
        deepgram: boolean;
        /** A key is saved. */
        elevenlabs: boolean;
        /** A key is saved. */
        openrouter: boolean;
        /** A key is saved. */
        sarvam: boolean;
        /** A key is saved. */
        gemini: boolean;
        /** A key is saved. */
        openai: boolean;
    };
}

/** A voice agent: its instructions, voice and what it can do on a call. */
export interface Agent {
    /** Agent id. */
    id: string;
    /** Name. */
    name: string;
    /** Instructions the agent follows. */
    systemPrompt: string;
    /** The first thing it says. */
    openingMessage: string;
    /** The agent's voice. */
    voice: {
        /** What runs the conversation. */
        engine: "twilio_standard" | "classic" | "deepgram_agent" | "sarvam" | "gemini_live" | "openai_realtime";
        /** Voice id on that engine. Null for twilio_standard. */
        id: string | null;
        /** Voice name, where the engine has one. */
        name: string | null;
        /** Language code, or auto / multi. */
        language: string;
        /** OpenAI Realtime model. Null on other engines, or for the default. */
        model: string | null;
    };
    /** Number it calls from. */
    phoneNumberId: string | null;
    /** Knowledge base it answers from. */
    knowledgeBaseId: string | null;
    /** Booking during calls. */
    appointments: {
        /** It can check free slots and book. */
        enabled: boolean;
        /** When and how to book. */
        instructions: string;
    };
    /** Handing calls to people. */
    transfer: {
        /** It can hand the caller to a person. SIP calls only. */
        enabled: boolean;
        /** Destination used when none fits better. */
        defaultDestinationId: string | null;
        /** How long to ring a person. */
        ringTimeoutSeconds: number;
        /** Attempts per call. */
        maxTransfersPerCall: number;
        /** The agent takes over again when nobody answers. */
        returnToAgentOnFailure: boolean;
        destinations: Array<{
            /** Your own id, such as sales. */
            id: string;
            /** What the agent calls it. */
            name: string;
            /** Number to ring. */
            phoneNumber: string;
            /** In use. */
            enabled: boolean;
            /** Overrides ringTimeoutSeconds. */
            timeoutSeconds: number | null;
        }>;
    };
    /** How it takes turns. */
    turnTaking: {
        /** How easily the caller interrupts. */
        interruptSensitivity: "low" | "normal" | "high";
        /** Pause that ends the caller's phrase. Null is the default. */
        endpointingMs: number | null;
        /** Wait before replying. Null is the default. */
        silenceWaitMs: number | null;
    };
    /** Webhook tools it can use. */
    toolIds: string[];
    /** Connected apps it can use. */
    connectedAppIds: string[];
    /** WhatsApp messages it may send during a call. */
    whatsapp: {
        /** WhatsApp number it sends from. */
        numberId: string | null;
        /** Text messages. */
        canSendMessages: boolean;
        /** Approved templates. */
        canSendTemplates: boolean;
        /** Messages for later. */
        canSchedule: boolean;
        /** Messages with buttons. */
        canSendButtons: boolean;
    };
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
}

/** A voice an agent can use. */
export interface Voice {
    /** Pass this as voice.id. */
    id: string;
    /** Name. */
    name: string;
    /** Gender, accent and similar, when known. */
    description: string;
    /** Language it is listed for. */
    language: string | null;
    /** A sample to listen to. */
    previewUrl: string | null;
}

/** An agent's public face: a link and a website widget people can talk to it through. */
export interface Widget {
    /** Agent id. */
    agentId: string;
    /** Shown before the visitor starts talking. */
    welcomeMessage: string;
    /** The public link works. */
    linkEnabled: boolean;
    /** The page anyone can talk to the agent on. */
    linkUrl: string | null;
    /** The website widget works. */
    embedEnabled: boolean;
    /** Paste before </body> on your site. */
    embedCode: string | null;
    /** Sites the widget may run on. Empty allows any. */
    allowedOrigins: string[];
    /** Longest call. */
    maxCallSeconds: number;
    /** Total per day. */
    maxDailyMinutes: number;
    /** Calls per visitor per day. */
    maxCallsPerVisitor: number;
    /** Calls at once. */
    maxConcurrentCalls: number;
}

/** A phone call or meeting, without its transcript. */
export interface Call {
    /** Call id. */
    id: string;
    /** The carrier's id: a Twilio CallSid, or sip-… for SIP. */
    providerCallId: string;
    /** Where the call is. completed, failed, busy, no-answer and canceled are final. */
    status: "initiated" | "queued" | "ringing" | "in-progress" | "completed" | "failed" | "busy" | "no-answer" | "canceled";
    /** Who called. */
    direction: "inbound" | "outbound";
    /** How it was carried. */
    provider: "twilio" | "sip" | "meeting";
    /** Agent on the call. */
    agentId: string | null;
    /** Lead on the call. */
    leadId: string | null;
    /** Campaign it belongs to. */
    campaignId: string | null;
    /** Length. */
    durationSeconds: number;
    /** Start. */
    startedAt: string | null;
    /** End. */
    endedAt: string | null;
    /** Set when the campaign detects answering machines. */
    answeredBy: "human" | "machine" | "fax" | "unknown" | null;
    /** A recording can be downloaded. */
    hasRecording: boolean;
    /** What happened, once analysed. */
    summary: string | null;
    /** Whether the lead qualified, once analysed. */
    qualified: boolean | null;
    /** 0 to 100, once analysed. */
    qualificationScore: number | null;
    /** When it was created. */
    createdAt: string;
}

/** A call with everything that happened on it. */
export interface CallDetail {
    /** Call id. */
    id: string;
    /** The carrier's id: a Twilio CallSid, or sip-… for SIP. */
    providerCallId: string;
    /** Where the call is. completed, failed, busy, no-answer and canceled are final. */
    status: "initiated" | "queued" | "ringing" | "in-progress" | "completed" | "failed" | "busy" | "no-answer" | "canceled";
    /** Who called. */
    direction: "inbound" | "outbound";
    /** How it was carried. */
    provider: "twilio" | "sip" | "meeting";
    /** Agent on the call. */
    agentId: string | null;
    /** Lead on the call. */
    leadId: string | null;
    /** Campaign it belongs to. */
    campaignId: string | null;
    /** Length. */
    durationSeconds: number;
    /** Start. */
    startedAt: string | null;
    /** End. */
    endedAt: string | null;
    /** Set when the campaign detects answering machines. */
    answeredBy: "human" | "machine" | "fax" | "unknown" | null;
    /** A recording can be downloaded. */
    hasRecording: boolean;
    /** What happened, once analysed. */
    summary: string | null;
    /** Whether the lead qualified, once analysed. */
    qualified: boolean | null;
    /** 0 to 100, once analysed. */
    qualificationScore: number | null;
    /** When it was created. */
    createdAt: string;
    /** The conversation in order. */
    transcript: Array<{
        /** Who spoke. */
        role: "agent" | "caller" | "tool";
        /** What was said. */
        text: string;
        /** When. */
        at: string | null;
    }>;
    /** Null until the call is analysed. */
    analysis: {
        /** Why it qualified or not. */
        reason: string | null;
        /** Budget mentioned. */
        budget: string | null;
        /** Timeline mentioned. */
        timeline: string | null;
        /** What to do next. */
        nextSteps: string | null;
        /** Overall read of the call. */
        opinion: string | null;
    } | null;
    /** Attempts to hand the caller to a person. */
    transfers: Array<{
        /** Who was rung. */
        destination: string | null;
        /** How it went. */
        status: string;
        /** Why the agent transferred. */
        reason: string | null;
        /** When. */
        at: string | null;
    }>;
    /** Tools the agent used. */
    toolCalls: Array<{
        /** Tool name. */
        tool: string;
        /** It worked. */
        ok: boolean;
        /** What went wrong. */
        error: string | null;
        /** When. */
        at: string | null;
    }>;
    /** Problems during the call. */
    errors: Array<{
        /** Where. */
        service: string | null;
        /** What went wrong. */
        message: string;
    }>;
}

/** A person to call. */
export interface Lead {
    /** Lead id. */
    id: string;
    /** Name. */
    name: string;
    /** Digits only, with country code. */
    phone: string;
    /** Your own fields, by name. An agent's prompt can use them as {{name}}. */
    fields: Record<string, unknown>;
    tags: string[];
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
}

/** A list of leads for one agent to call. */
export interface Campaign {
    /** Campaign id. */
    id: string;
    /** Name. */
    name: string;
    /** Agent that calls. */
    agentId: string | null;
    /** idle has not started. */
    status: "idle" | "scheduled" | "running" | "completed" | "stopped";
    /** Leads in it. */
    leadCount: number;
    /** When it starts by itself. */
    scheduledAt: string | null;
    /** When the current run started. */
    startedAt: string | null;
    /** Calls at once. Null is no cap. */
    maxConcurrentCalls: number | null;
    /** What to do when a machine answers. */
    answeringMachine: "off" | "hangup" | "voicemail";
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
}

/** A campaign with the results of its current run. */
export interface CampaignDetail {
    /** Campaign id. */
    id: string;
    /** Name. */
    name: string;
    /** Agent that calls. */
    agentId: string | null;
    /** idle has not started. */
    status: "idle" | "scheduled" | "running" | "completed" | "stopped";
    /** Leads in it. */
    leadCount: number;
    /** When it starts by itself. */
    scheduledAt: string | null;
    /** When the current run started. */
    startedAt: string | null;
    /** Calls at once. Null is no cap. */
    maxConcurrentCalls: number | null;
    /** What to do when a machine answers. */
    answeringMachine: "off" | "hangup" | "voicemail";
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
    /** Calls of the current run. */
    results: {
        /** Calls placed. */
        total: number;
        /** Ringing or in progress. */
        active: number;
        /** Calls: completed. */
        completed: number;
        /** Calls: failed. */
        failed: number;
        /** Calls: busy. */
        busy: number;
        /** Calls: noAnswer. */
        noAnswer: number;
        /** Calls: canceled. */
        canceled: number;
        /** Calls: qualified. */
        qualified: number;
    };
}

/** A booking. */
export interface Appointment {
    /** Appointment id. */
    id: string;
    /** State. */
    status: "scheduled" | "completed" | "canceled";
    /** Start. */
    startsAt: string;
    /** Length. */
    durationMinutes: number;
    /** Agent that booked it or owns it. */
    agentId: string | null;
    /** Lead it is for. */
    leadId: string | null;
    /** Name. */
    clientName: string;
    /** Phone number. */
    clientPhone: string;
    /** Notes. */
    notes: string;
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
}

/** The weekly slots agents book into. */
export interface Availability {
    /** Time zone the hours are in. */
    timeZone: string;
    hours: Array<{
        /** Day of the week. */
        day: "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";
        /** Start, HH:mm in your time zone. */
        startTime: string;
        /** End, HH:mm in your time zone. */
        endTime: string;
    }>;
}

/** A slot nobody has booked. */
export interface FreeSlot {
    /** Start. */
    startsAt: string;
    /** End. */
    endsAt: string;
}

/** What an agent knows about a business. */
export interface KnowledgeBase {
    /** Knowledge base id. */
    id: string;
    /** Name. */
    name: string;
    /** A note for you. */
    description: string;
    /** What the business is and does, hours, contact. */
    basicInfo: string;
    faqs: Array<{
        /** Question. */
        question: string;
        /** Answer. */
        answer: string;
    }>;
    /** Anything else. */
    otherInfo: string;
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
}

/** A number agents call from and answer. */
export interface PhoneNumber {
    /** Phone number id. */
    id: string;
    /** The number. */
    phoneNumber: string;
    /** Label. */
    name: string;
    /** Carrier type. */
    provider: "twilio" | "sip";
    /** SIP trunk, for sip numbers. */
    sipTrunkId: string | null;
    /** Agent that answers. Null when none does. */
    inboundAgentId: string | null;
    /** Where callers go when no agent can answer. */
    fallbackNumber: string | null;
    /** In use. */
    status: "active" | "inactive";
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
}

/** A connection to a SIP carrier. The password is never returned. */
export interface SipTrunk {
    /** SIP trunk id. */
    id: string;
    /** Label. */
    name: string;
    /** Carrier host. */
    host: string;
    /** Port. */
    port: number;
    /** Transport. */
    transport: "udp" | "tcp" | "tls";
    /** Login. */
    username: string;
    /** A password is saved. */
    hasPassword: boolean;
    /** Auth realm. */
    authRealm: string;
    /** Caller ID when a number has none. */
    defaultCallerId: string;
    /** Put before each number dialled. */
    dialPrefix: string;
    /** Dial without the +. */
    stripPlus: boolean;
    /** Codecs in order. */
    codecs: string;
    /** State. */
    status: "active" | "inactive" | "error";
    /** Last test. */
    lastTestedAt: string | null;
    /** How it went. */
    lastTestPassed: boolean | null;
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
}

/** Whether the carrier answered. */
export interface SipTrunkTest {
    /** It answered. */
    reachable: boolean;
    /** Details. */
    message: string;
    /** When. */
    testedAt: string;
}

/** An HTTP request an agent can make during a call. Header values are never returned. */
export interface Tool {
    /** Tool id. */
    id: string;
    /** What the agent calls it. */
    name: string;
    /** Tells the agent when to use it. */
    description: string;
    /** JSON Schema of what the agent fills in. */
    parameters: Record<string, unknown>;
    /** Address requested. */
    url: string;
    /** HTTP method. */
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    /** Headers sent. */
    headerNames: string[];
    /** Time allowed. */
    timeoutMs: number;
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
}

/** What came back from running a tool once. */
export interface ToolTest {
    /** It worked. */
    ok: boolean;
    /** HTTP status received. */
    httpStatus: number | null;
    /** Time taken. */
    durationMs: number;
    /** What the agent would hear back. */
    output: string;
}

/** Another app whose tools agents can use during calls (a remote MCP server). */
export interface ConnectedApp {
    /** Connected app id. */
    id: string;
    /** Name. */
    name: string;
    /** Server address. */
    url: string;
    /** State. */
    status: "pending" | "ready" | "needs_auth" | "error";
    /** Why it is not ready. */
    error: string | null;
    tools: Array<{
        /** Tool name. */
        name: string;
        /** What it does. */
        description: string;
        /** Agents may use it. */
        enabled: boolean;
    }>;
    /** When it was created. */
    createdAt: string;
    /** When it last changed. */
    updatedAt: string;
}

/** An agent in a Zoom, Google Meet or Teams meeting. Its transcript is on the call with the same id. */
export interface Meeting {
    /** Meeting id, also a call id. */
    id: string;
    /** Where it is. */
    status: "joining" | "waiting_room" | "in_meeting" | "ended" | "failed";
    /** Agent. */
    agentId: string | null;
    /** Lead. */
    leadId: string | null;
    /** Meeting link. */
    meetingUrl: string | null;
    /** zoom, google_meet or teams. */
    platform: string | null;
    /** Name shown in the meeting. */
    botName: string | null;
    /** When it speaks. */
    respondWhen: "addressed" | "always";
    /** What went wrong. */
    error: string | null;
    /** Length. */
    durationSeconds: number;
    /** When it was sent. */
    createdAt: string;
    /** When it got in. */
    joinedAt: string | null;
    /** When it left. */
    endedAt: string | null;
}

/** A connected WhatsApp number. */
export interface WhatsAppNumber {
    /** WhatsApp number id. */
    id: string;
    /** Label. */
    name: string;
    /** The number. */
    phoneNumber: string;
    /** Name customers see. */
    verifiedName: string;
    /** connected, or why not. */
    status: string;
    /** Meta's quality rating. */
    quality: string;
    /** Agent that answers chats. */
    inboundAgentId: string | null;
    /** When it was connected. */
    createdAt: string;
}

/** A message Meta approves in advance, needed to write first or after 24 hours of silence. */
export interface WhatsAppTemplate {
    /** Template id. */
    id: string;
    /** WhatsApp number. */
    whatsappNumberId: string;
    /** Name. */
    name: string;
    /** Language code. */
    language: string;
    /** UTILITY, MARKETING or AUTHENTICATION. */
    category: string | null;
    /** Meta's review: APPROVED can be sent. */
    status: string | null;
    /** Text, with {{1}} placeholders. */
    body: string;
    /** Placeholders to fill. */
    parameterCount: number;
}

/** A WhatsApp message. */
export interface WhatsAppMessage {
    /** Message id. */
    id: string;
    /** Who wrote. */
    direction: "inbound" | "outbound";
    /** text, template, audio, image and so on. */
    type: string;
    /** Text. */
    text: string;
    /** What a voice note says. */
    voiceTranscript: string | null;
    /** Template used. */
    template: {
        /** Template name. */
        name: string;
        /** Language. */
        language: string | null;
    } | null;
    /** sent, delivered, read, failed or received. */
    status: string | null;
    /** Why it failed. */
    error: string | null;
    /** When. */
    createdAt: string;
}

/** A WhatsApp message waiting to go. */
export interface ScheduledWhatsAppMessage {
    /** Scheduled message id. */
    id: string;
    /** WhatsApp number. */
    whatsappNumberId: string;
    /** Recipient. */
    to: string;
    /** When it goes. */
    sendAt: string;
    /** State. */
    status: "pending" | "sending" | "sent" | "failed" | "canceled";
    /** Text. */
    text: string | null;
    /** Template used. */
    template: {
        /** Template name. */
        name: string;
        /** Language. */
        language: string | null;
    } | null;
    /** Why it failed. */
    error: string | null;
    /** When it was scheduled. */
    createdAt: string;
}

/** One of the two is set: the message sent now, or the one scheduled. */
export interface WhatsAppSendResult {
    /** A WhatsApp message. */
    message: {
        /** Message id. */
        id: string;
        /** Who wrote. */
        direction: "inbound" | "outbound";
        /** text, template, audio, image and so on. */
        type: string;
        /** Text. */
        text: string;
        /** What a voice note says. */
        voiceTranscript: string | null;
        /** Template used. */
        template: {
            /** Template name. */
            name: string;
            /** Language. */
            language: string | null;
        } | null;
        /** sent, delivered, read, failed or received. */
        status: string | null;
        /** Why it failed. */
        error: string | null;
        /** When. */
        createdAt: string;
    } | null;
    /** A WhatsApp message waiting to go. */
    scheduled: {
        /** Scheduled message id. */
        id: string;
        /** WhatsApp number. */
        whatsappNumberId: string;
        /** Recipient. */
        to: string;
        /** When it goes. */
        sendAt: string;
        /** State. */
        status: "pending" | "sending" | "sent" | "failed" | "canceled";
        /** Text. */
        text: string | null;
        /** Template used. */
        template: {
            /** Template name. */
            name: string;
            /** Language. */
            language: string | null;
        } | null;
        /** Why it failed. */
        error: string | null;
        /** When it was scheduled. */
        createdAt: string;
    } | null;
}

/** A WhatsApp chat. */
export interface WhatsAppConversation {
    /** Conversation id. */
    id: string;
    /** WhatsApp number. */
    whatsappNumberId: string;
    /** Agent that answers. */
    agentId: string | null;
    /** The other person's number. */
    contactPhone: string;
    /** Their WhatsApp name. */
    contactName: string;
    /** Matching lead. */
    leadId: string | null;
    /** They asked not to be messaged. */
    optedOut: boolean;
    /** State. */
    status: "open" | "closed";
    /** Messages. */
    messageCount: number;
    /** First message. */
    startedAt: string | null;
    /** Latest message. */
    lastMessageAt: string | null;
}

/** A WhatsApp chat with its latest 200 messages. */
export interface WhatsAppConversationDetail {
    /** Conversation id. */
    id: string;
    /** WhatsApp number. */
    whatsappNumberId: string;
    /** Agent that answers. */
    agentId: string | null;
    /** The other person's number. */
    contactPhone: string;
    /** Their WhatsApp name. */
    contactName: string;
    /** Matching lead. */
    leadId: string | null;
    /** They asked not to be messaged. */
    optedOut: boolean;
    /** State. */
    status: "open" | "closed";
    /** Messages. */
    messageCount: number;
    /** First message. */
    startedAt: string | null;
    /** Latest message. */
    lastMessageAt: string | null;
    messages: Array<{
        /** Message id. */
        id: string;
        /** Who wrote. */
        direction: "inbound" | "outbound";
        /** text, template, audio, image and so on. */
        type: string;
        /** Text. */
        text: string;
        /** What a voice note says. */
        voiceTranscript: string | null;
        /** Template used. */
        template: {
            /** Template name. */
            name: string;
            /** Language. */
            language: string | null;
        } | null;
        /** sent, delivered, read, failed or received. */
        status: string | null;
        /** Why it failed. */
        error: string | null;
        /** When. */
        createdAt: string;
    }>;
}

/** Where events are sent. */
export interface Webhook {
    /** Your address. */
    url: string | null;
    /** Events are being sent. */
    enabled: boolean;
    /** Events sent. */
    events: Array<"inboundCall" | "outboundCall" | "callCompleted" | "leadCreated" | "leadQualified" | "campaignCompleted" | "appointmentBooked" | "appointmentCanceled" | "callTransferred" | "transferFailed">;
}

/** The key events and tool requests are signed with. */
export interface WebhookSecret {
    /** Signs X-IntelliCall-Signature. Keep it on your server. */
    secret: string;
}

/** A customer of this platform. */
export interface Customer {
    /** Customer id. */
    id: string;
    /** Name. */
    name: string;
    /** Email address. */
    email: string;
    /** They can sign in. */
    active: boolean;
    /** They run the platform too. */
    admin: boolean;
    /** Plan. */
    planId: string | null;
    /** Plan name. */
    planName: string | null;
    /** active, inactive, canceled or trialing. */
    planStatus: string;
    /** When the plan ends. */
    planExpiresAt: string | null;
    /** When they joined. */
    createdAt: string;
}

/** A plan customers can be on. */
export interface Plan {
    /** Plan id. */
    id: string;
    /** Name. */
    name: string;
    /** Description. */
    description: string;
    /** Price. */
    price: number;
    /** How often it is paid. */
    interval: "monthly" | "yearly" | "one-time";
    /** It can be bought. */
    active: boolean;
    /** What it allows. */
    limits: Record<string, number>;
}

/** What was deleted. */
export interface Deleted {
    /** Its id. */
    id: string;
    /** Always true. */
    deleted: boolean;
}

/** What happened to a batch of leads. */
export interface LeadBatch {
    /** Leads added. */
    created: number;
    /** In the order sent. */
    ids: string[];
}

/** What `agents.list` takes. */
export interface ListAgentsInput {
    /** Only agents whose name contains this. */
    search?: string;
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `agents.create` takes. */
export interface CreateAgentInput {
    /** Name, for you and for the agent to introduce itself. */
    name: string;
    /** Who the agent is, what it should achieve and how it should behave. {{name}} and {{your_field}} are replaced with the lead's. */
    systemPrompt: string;
    /** The first thing it says when the call connects. Placeholders work here too. */
    openingMessage: string;
    /** What it sounds like. Send only what should change. */
    voice?: {
        /** classic (Deepgram, ElevenLabs and an OpenRouter model), deepgram_agent, sarvam (Indian languages), gemini_live, openai_realtime, or twilio_standard (basic, Twilio numbers only). gemini_live and openai_realtime need a SIP number or a custom-voice Twilio call. Each engine needs its provider keys in Settings. */
        engine?: "twilio_standard" | "classic" | "deepgram_agent" | "sarvam" | "gemini_live" | "openai_realtime";
        /** A voice id from listVoices for the same engine. */
        id?: string;
        /** Voice name to show, for ElevenLabs voices. */
        name?: string;
        /** Language code such as en, es, hi-IN. "auto" on gemini_live and openai_realtime, "multi" on the others, follows the caller. */
        language?: string;
        /** OpenAI Realtime model, for that engine only. */
        model?: string;
    };
    /** Number it calls from. Needed before it can place calls. */
    phoneNumberId?: string | null;
    /** Knowledge base it answers from. */
    knowledgeBaseId?: string | null;
    /** Booking during calls. Set opening hours first. */
    appointments?: {
        /** Let it check free slots and book during calls. */
        enabled?: boolean;
        /** When and how to book. */
        instructions?: string;
    };
    /** Handing calls to people. Send only what should change. */
    transfer?: {
        /** Let it hand the caller to a person. Works on SIP numbers. */
        enabled?: boolean;
        /** Destination to use when none fits better. */
        defaultDestinationId?: string | null;
        /** How long to ring a person. */
        ringTimeoutSeconds?: number;
        /** Attempts per call. */
        maxTransfersPerCall?: number;
        /** The agent takes over again when nobody answers. */
        returnToAgentOnFailure?: boolean;
        /** Replaces the whole list. */
        destinations?: Array<{
            /** Your own id: lowercase letters, digits, - and _. */
            id: string;
            /** What the agent calls it, such as "Sales team". */
            name: string;
            /** Number to ring, with country code. */
            phoneNumber: string;
            /** In use. */
            enabled?: boolean;
            /** Overrides ringTimeoutSeconds. */
            timeoutSeconds?: number | null;
        }>;
    };
    /** How it takes turns. The defaults suit most calls. */
    turnTaking?: {
        /** How easily the caller can interrupt. */
        interruptSensitivity?: "low" | "normal" | "high";
        /** Pause that ends the caller's phrase. Null is the default. */
        endpointingMs?: number | null;
        /** Wait before replying. Null is the default. */
        silenceWaitMs?: number | null;
    };
    /** Tools it can use during calls. Replaces the list. */
    toolIds?: string[];
    /** Connected apps it can use during calls. Replaces the list. */
    connectedAppIds?: string[];
    /** WhatsApp messages it may send during a call. */
    whatsapp?: {
        /** WhatsApp number it sends from. */
        numberId?: string | null;
        /** Let it send text messages. */
        canSendMessages?: boolean;
        /** Let it send approved templates. */
        canSendTemplates?: boolean;
        /** Let it schedule messages for later. */
        canSchedule?: boolean;
        /** Let it send messages with buttons. */
        canSendButtons?: boolean;
    };
}

/** What `agents.update` takes. */
export interface UpdateAgentInput {
    /** Name, for you and for the agent to introduce itself. */
    name?: string;
    /** Who the agent is, what it should achieve and how it should behave. {{name}} and {{your_field}} are replaced with the lead's. */
    systemPrompt?: string;
    /** The first thing it says when the call connects. Placeholders work here too. */
    openingMessage?: string;
    /** What it sounds like. Send only what should change. */
    voice?: {
        /** classic (Deepgram, ElevenLabs and an OpenRouter model), deepgram_agent, sarvam (Indian languages), gemini_live, openai_realtime, or twilio_standard (basic, Twilio numbers only). gemini_live and openai_realtime need a SIP number or a custom-voice Twilio call. Each engine needs its provider keys in Settings. */
        engine?: "twilio_standard" | "classic" | "deepgram_agent" | "sarvam" | "gemini_live" | "openai_realtime";
        /** A voice id from listVoices for the same engine. */
        id?: string;
        /** Voice name to show, for ElevenLabs voices. */
        name?: string;
        /** Language code such as en, es, hi-IN. "auto" on gemini_live and openai_realtime, "multi" on the others, follows the caller. */
        language?: string;
        /** OpenAI Realtime model, for that engine only. */
        model?: string;
    };
    /** Number it calls from. Needed before it can place calls. */
    phoneNumberId?: string | null;
    /** Knowledge base it answers from. */
    knowledgeBaseId?: string | null;
    /** Booking during calls. Set opening hours first. */
    appointments?: {
        /** Let it check free slots and book during calls. */
        enabled?: boolean;
        /** When and how to book. */
        instructions?: string;
    };
    /** Handing calls to people. Send only what should change. */
    transfer?: {
        /** Let it hand the caller to a person. Works on SIP numbers. */
        enabled?: boolean;
        /** Destination to use when none fits better. */
        defaultDestinationId?: string | null;
        /** How long to ring a person. */
        ringTimeoutSeconds?: number;
        /** Attempts per call. */
        maxTransfersPerCall?: number;
        /** The agent takes over again when nobody answers. */
        returnToAgentOnFailure?: boolean;
        /** Replaces the whole list. */
        destinations?: Array<{
            /** Your own id: lowercase letters, digits, - and _. */
            id: string;
            /** What the agent calls it, such as "Sales team". */
            name: string;
            /** Number to ring, with country code. */
            phoneNumber: string;
            /** In use. */
            enabled?: boolean;
            /** Overrides ringTimeoutSeconds. */
            timeoutSeconds?: number | null;
        }>;
    };
    /** How it takes turns. The defaults suit most calls. */
    turnTaking?: {
        /** How easily the caller can interrupt. */
        interruptSensitivity?: "low" | "normal" | "high";
        /** Pause that ends the caller's phrase. Null is the default. */
        endpointingMs?: number | null;
        /** Wait before replying. Null is the default. */
        silenceWaitMs?: number | null;
    };
    /** Tools it can use during calls. Replaces the list. */
    toolIds?: string[];
    /** Connected apps it can use during calls. Replaces the list. */
    connectedAppIds?: string[];
    /** WhatsApp messages it may send during a call. */
    whatsapp?: {
        /** WhatsApp number it sends from. */
        numberId?: string | null;
        /** Let it send text messages. */
        canSendMessages?: boolean;
        /** Let it send approved templates. */
        canSendTemplates?: boolean;
        /** Let it schedule messages for later. */
        canSchedule?: boolean;
        /** Let it send messages with buttons. */
        canSendButtons?: boolean;
    };
}

/** What `voices.list` takes. */
export interface ListVoicesInput {
    /** Voice engine. */
    engine: "twilio_standard" | "classic" | "deepgram_agent" | "sarvam" | "gemini_live" | "openai_realtime";
    /** Only voices for this language code. */
    language?: string;
    /** Only voices whose name or description contains this. */
    search?: string;
    /** How many to return. */
    limit?: number;
}

/** What `agents.updateWidget` takes. */
export interface UpdateAgentWidgetInput {
    /** Public link. */
    linkEnabled?: boolean;
    /** Website widget. */
    embedEnabled?: boolean;
    /** Shown before the visitor starts talking. */
    welcomeMessage?: string;
    /** Sites the widget may run on. Empty allows any. */
    allowedOrigins?: string[];
    /** Longest call. */
    maxCallSeconds?: number;
    /** Total per day. */
    maxDailyMinutes?: number;
    /** Calls per visitor per day. */
    maxCallsPerVisitor?: number;
    /** Calls at once. */
    maxConcurrentCalls?: number;
}

/** What `calls.create` takes. */
export interface CreateCallInput {
    /** Agent that calls. */
    agentId: string;
    /** Number to call, with + and country code. A lead with this number is used, or made. */
    to?: string;
    /** Call this lead instead of a number. */
    leadId?: string;
    /** Name for the lead, when a new one is made. */
    name?: string;
    /** Call from this number instead of the agent's. */
    phoneNumberId?: string;
    /** Tags for the lead, when a new one is made. */
    tags?: string[];
}

/** What `calls.list` takes. */
export interface ListCallsInput {
    /** Only this agent's. */
    agentId?: string;
    /** Only with this lead. */
    leadId?: string;
    /** Only in this campaign. */
    campaignId?: string;
    /** Only in this state. */
    status?: "initiated" | "queued" | "ringing" | "in-progress" | "completed" | "failed" | "busy" | "no-answer" | "canceled";
    /** Only these. */
    direction?: "inbound" | "outbound";
    /** Only these. */
    provider?: "twilio" | "sip" | "meeting";
    /** Only calls analysed as qualified (true) or not (false). */
    qualified?: boolean;
    /** Created at or after. */
    from?: string;
    /** Created at or before. */
    to?: string;
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `leads.list` takes. */
export interface ListLeadsInput {
    /** Only with this tag. */
    tag?: string;
    /** Only with this phone number. */
    phone?: string;
    /** Only where the name or phone contains this. */
    search?: string;
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `leads.create` takes. */
export interface CreateLeadInput {
    /** Name. */
    name: string;
    /** Phone number with country code. Anything but digits is dropped. */
    phone: string;
    /** Your own fields, such as {"company": "Acme"}. An agent's prompt uses them as {{company}}. */
    fields?: Record<string, string | number | boolean | null>;
    /** Tags. */
    tags?: string[];
}

/** What `leads.update` takes. */
export interface UpdateLeadInput {
    /** Name. */
    name?: string;
    /** Phone number with country code. Anything but digits is dropped. */
    phone?: string;
    /** Your own fields, such as {"company": "Acme"}. An agent's prompt uses them as {{company}}. */
    fields?: Record<string, string | number | boolean | null>;
    /** Tags. */
    tags?: string[];
}

/** What `leads.createMany` takes. */
export interface CreateLeadsInput {
    /** Leads to add. */
    leads: Array<{
        /** Name. */
        name: string;
        /** Phone number with country code. Anything but digits is dropped. */
        phone: string;
        /** Your own fields, such as {"company": "Acme"}. An agent's prompt uses them as {{company}}. */
        fields?: Record<string, string | number | boolean | null>;
        /** Tags. */
        tags?: string[];
    }>;
}

/** What `campaigns.list` takes. */
export interface ListCampaignsInput {
    /** Only in this state. */
    status?: "idle" | "scheduled" | "running" | "completed" | "stopped";
    /** Only this agent's. */
    agentId?: string;
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `campaigns.create` takes. */
export interface CreateCampaignInput {
    /** Name. */
    name: string;
    /** Agent that calls. It needs a phone number. */
    agentId: string;
    /** Leads to call, in order. Send this or leadTag. */
    leadIds?: string[];
    /** Call every lead that has this tag now. Leads tagged later are not added. */
    leadTag?: string;
    /** Start by itself at this time. Null waits for startCampaign. */
    scheduledAt?: string | null;
    /** Calls at once. Null is no cap. */
    maxConcurrentCalls?: number | null;
    /** hangup ends the call when a machine answers. Leaving a recorded voicemail is set up in the dashboard. */
    answeringMachine?: "off" | "hangup";
}

/** What `campaigns.update` takes. */
export interface UpdateCampaignInput {
    /** Name. */
    name?: string;
    /** Agent that calls. It needs a phone number. */
    agentId?: string;
    /** Leads to call, in order. Send this or leadTag. */
    leadIds?: string[];
    /** Call every lead that has this tag now. Leads tagged later are not added. */
    leadTag?: string;
    /** Start by itself at this time. Null waits for startCampaign. */
    scheduledAt?: string | null;
    /** Calls at once. Null is no cap. */
    maxConcurrentCalls?: number | null;
    /** hangup ends the call when a machine answers. Leaving a recorded voicemail is set up in the dashboard. */
    answeringMachine?: "off" | "hangup";
}

/** What `appointments.list` takes. */
export interface ListAppointmentsInput {
    /** Only in this state. */
    status?: "scheduled" | "completed" | "canceled";
    /** Starting at or after. */
    from?: string;
    /** Starting at or before. */
    to?: string;
    /** Only this agent's. */
    agentId?: string;
    /** Only for this lead. */
    leadId?: string;
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `appointments.create` takes. */
export interface CreateAppointmentInput {
    /** Agent it belongs to. */
    agentId: string;
    /** Lead it is for. */
    leadId: string;
    /** Start, with a time zone: 2026-03-14T15:00:00Z or +01:00. */
    startsAt: string;
    /** Length. */
    durationMinutes?: number;
    /** Name for this booking. */
    clientName?: string;
    /** Phone number for this booking. */
    clientPhone?: string;
    /** Notes. */
    notes?: string;
}

/** What `appointments.update` takes. */
export interface UpdateAppointmentInput {
    /** Start, with a time zone: 2026-03-14T15:00:00Z or +01:00. */
    startsAt?: string;
    /** Length. */
    durationMinutes?: number;
    /** Name for this booking. */
    clientName?: string;
    /** Phone number for this booking. */
    clientPhone?: string;
    /** Notes. */
    notes?: string;
    /** New state. */
    status?: "scheduled" | "completed" | "canceled";
}

/** What `appointments.listFreeSlots` takes. */
export interface ListFreeSlotsInput {
    /** How many days ahead. */
    days?: number;
}

/** What `appointments.setAvailability` takes. */
export interface SetAvailabilityInput {
    /** Every slot of the week. */
    hours: Array<{
        /** Day of the week. */
        day: "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";
        /** Start, HH:mm in your time zone. */
        startTime: string;
        /** End, HH:mm in your time zone. */
        endTime: string;
    }>;
}

/** What `knowledgeBases.list` takes. */
export interface ListKnowledgeBasesInput {
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `knowledgeBases.create` takes. */
export interface CreateKnowledgeBaseInput {
    /** Name. */
    name: string;
    /** A note for you. Agents do not see it. */
    description?: string;
    /** What the business is and does, hours, contact. */
    basicInfo?: string;
    /** Questions and answers. Replaces the list. */
    faqs?: Array<{
        /** Question. */
        question: string;
        /** Answer. */
        answer: string;
    }>;
    /** Anything else: prices, policies, stories. */
    otherInfo?: string;
}

/** What `knowledgeBases.update` takes. */
export interface UpdateKnowledgeBaseInput {
    /** Name. */
    name?: string;
    /** A note for you. Agents do not see it. */
    description?: string;
    /** What the business is and does, hours, contact. */
    basicInfo?: string;
    /** Questions and answers. Replaces the list. */
    faqs?: Array<{
        /** Question. */
        question: string;
        /** Answer. */
        answer: string;
    }>;
    /** Anything else: prices, policies, stories. */
    otherInfo?: string;
}

/** What `knowledgeBases.import` takes. */
export interface ImportKnowledgeBaseInput {
    /** Address of the page. */
    url: string;
    /** Name. Taken from the page when left out. */
    name?: string;
}

/** What `phoneNumbers.list` takes. */
export interface ListPhoneNumbersInput {
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `phoneNumbers.create` takes. */
export interface CreatePhoneNumberInput {
    /** The number, with + and country code. */
    phoneNumber: string;
    /** Label. */
    name: string;
    /** twilio uses the Twilio account in Settings; sip needs sipTrunkId. */
    provider?: "twilio" | "sip";
    /** SIP trunk that carries it. */
    sipTrunkId?: string | null;
    /** Agent that answers. Null for none. */
    inboundAgentId?: string | null;
    /** Where callers go when no agent can answer. */
    fallbackNumber?: string | null;
}

/** What `phoneNumbers.update` takes. */
export interface UpdatePhoneNumberInput {
    /** The number, with + and country code. */
    phoneNumber?: string;
    /** Label. */
    name?: string;
    /** twilio uses the Twilio account in Settings; sip needs sipTrunkId. */
    provider?: "twilio" | "sip";
    /** SIP trunk that carries it. */
    sipTrunkId?: string | null;
    /** Agent that answers. Null for none. */
    inboundAgentId?: string | null;
    /** Where callers go when no agent can answer. */
    fallbackNumber?: string | null;
    /** In use. */
    status?: "active" | "inactive";
}

/** What `sipTrunks.list` takes. */
export interface ListSipTrunksInput {
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `sipTrunks.create` takes. */
export interface CreateSipTrunkInput {
    /** Label. */
    name: string;
    /** The carrier's SIP host, not this server's. */
    host: string;
    /** Port. */
    port?: number;
    /** Transport. */
    transport?: "udp" | "tcp" | "tls";
    /** Login. Empty when the carrier checks your IP address instead. */
    username?: string;
    /** Password. Stored encrypted and never returned. */
    password?: string;
    /** Auth realm, if the carrier gave one. */
    authRealm?: string;
    /** Caller ID when a number has none. */
    defaultCallerId?: string;
    /** Put before each number dialled, if the carrier needs one. */
    dialPrefix?: string;
    /** Dial without the +. */
    stripPlus?: boolean;
    /** Codecs in order, such as PCMU,PCMA. */
    codecs?: string;
}

/** What `sipTrunks.update` takes. */
export interface UpdateSipTrunkInput {
    /** Label. */
    name?: string;
    /** The carrier's SIP host, not this server's. */
    host?: string;
    /** Port. */
    port?: number;
    /** Transport. */
    transport?: "udp" | "tcp" | "tls";
    /** Login. Empty when the carrier checks your IP address instead. */
    username?: string;
    /** Password. Stored encrypted and never returned. */
    password?: string;
    /** Auth realm, if the carrier gave one. */
    authRealm?: string;
    /** Caller ID when a number has none. */
    defaultCallerId?: string;
    /** Put before each number dialled, if the carrier needs one. */
    dialPrefix?: string;
    /** Dial without the +. */
    stripPlus?: boolean;
    /** Codecs in order, such as PCMU,PCMA. */
    codecs?: string;
    /** In use. */
    status?: "active" | "inactive";
}

/** What `tools.list` takes. */
export interface ListToolsInput {
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `tools.create` takes. */
export interface CreateToolInput {
    /** What the agent calls it: letters, digits and _, such as check_order_status. */
    name: string;
    /** Tell the agent when to use it and what it gets back. */
    description: string;
    /** JSON Schema of what the agent fills in: {"type": "object", "properties": {…}, "required": […]}. Up to 30 parameters, 3 levels deep. */
    parameters?: Record<string, unknown>;
    /** Address to request. Must be public. */
    url: string;
    /** HTTP method. POST when left out. */
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    /** Headers to send, such as {"Authorization": "Bearer …"}. Stored encrypted and never returned. Replaces the list; null keeps a header's saved value. */
    headers?: Record<string, string | null>;
    /** Time allowed before the agent carries on without it. 10000 when left out. */
    timeoutMs?: number;
}

/** What `tools.update` takes. */
export interface UpdateToolInput {
    /** What the agent calls it: letters, digits and _, such as check_order_status. */
    name?: string;
    /** Tell the agent when to use it and what it gets back. */
    description?: string;
    /** JSON Schema of what the agent fills in: {"type": "object", "properties": {…}, "required": […]}. Up to 30 parameters, 3 levels deep. */
    parameters?: Record<string, unknown>;
    /** Address to request. Must be public. */
    url?: string;
    /** HTTP method. POST when left out. */
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    /** Headers to send, such as {"Authorization": "Bearer …"}. Stored encrypted and never returned. Replaces the list; null keeps a header's saved value. */
    headers?: Record<string, string | null>;
    /** Time allowed before the agent carries on without it. 10000 when left out. */
    timeoutMs?: number;
}

/** What `tools.test` takes. */
export interface TestToolInput {
    /** Values for the tool's parameters. */
    arguments?: Record<string, unknown>;
}

/** What `connectedApps.list` takes. */
export interface ListConnectedAppsInput {
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `meetings.create` takes. */
export interface CreateMeetingInput {
    /** Agent to send. */
    agentId: string;
    /** https link to the meeting. */
    meetingUrl: string;
    /** Name shown in the meeting. The agent's when left out. */
    botName?: string;
    /** Lead it is about. */
    leadId?: string;
    /** addressed: only when someone says its name. always: whenever it is its turn. */
    respondWhen?: "addressed" | "always";
    /** Other names it answers to. */
    wakeNames?: string[];
    /** Leave after this long. 3600 when left out. */
    maxDurationSeconds?: number;
}

/** What `meetings.list` takes. */
export interface ListMeetingsInput {
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `whatsapp.listNumbers` takes. */
export interface ListWhatsAppNumbersInput {
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `whatsapp.listTemplates` takes. */
export interface ListWhatsAppTemplatesInput {
    /** WhatsApp number id. */
    whatsappNumberId: string;
    /** Only in this state. */
    status?: "APPROVED" | "PENDING" | "REJECTED" | "PAUSED" | "DISABLED";
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `whatsapp.createTemplate` takes. */
export interface CreateWhatsAppTemplateInput {
    /** WhatsApp number id. */
    whatsappNumberId: string;
    /** Lowercase letters, digits and _. */
    name: string;
    /** Such as en_US or es. */
    language?: string;
    /** UTILITY is about something the person asked for or bought. Meta can change it. */
    category: "UTILITY" | "MARKETING";
    /** Short title. */
    header?: string;
    /** Text, with {{1}}, {{2}} for the parts that change. */
    body: string;
    /** One example per placeholder, in order. */
    examples?: string[];
    /** Small print. */
    footer?: string;
}

/** What `whatsapp.sendMessage` takes. */
export interface SendWhatsAppMessageInput {
    /** WhatsApp number id. */
    whatsappNumberId: string;
    /** Recipient, with country code. */
    to: string;
    /** Text. Send this or template. */
    text?: string;
    /** An approved template. Send this or text. */
    template?: {
        /** Template name. */
        name: string;
        /** Language code, when the template has several. */
        language?: string;
        /** Values for {{1}}, {{2}} in order. */
        parameters?: string[];
    };
    /** Send later, up to 30 days ahead. */
    sendAt?: string;
}

/** What `whatsapp.listConversations` takes. */
export interface ListWhatsAppConversationsInput {
    /** WhatsApp number id. */
    whatsappNumberId?: string;
    /** Only this agent's. */
    agentId?: string;
    /** Only in this state. */
    status?: "open" | "closed";
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `whatsapp.listScheduledMessages` takes. */
export interface ListScheduledWhatsAppMessagesInput {
    /** WhatsApp number id. */
    whatsappNumberId?: string;
    /** Only in this state. */
    status?: "pending" | "sending" | "sent" | "failed" | "canceled";
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `webhook.update` takes. */
export interface UpdateWebhookInput {
    /** Public address that takes POST requests. Null removes it. */
    url?: string | null;
    /** Send events. */
    enabled?: boolean;
    /** Events to send. Replaces the list. */
    events?: Array<"inboundCall" | "outboundCall" | "callCompleted" | "leadCreated" | "leadQualified" | "campaignCompleted" | "appointmentBooked" | "appointmentCanceled" | "callTransferred" | "transferFailed">;
}

/** What `webhook.test` takes. */
export interface TestWebhookInput {
    /** Event to send. */
    event?: "inboundCall" | "outboundCall" | "callCompleted" | "leadCreated" | "leadQualified" | "campaignCompleted" | "appointmentBooked" | "appointmentCanceled" | "callTransferred" | "transferFailed";
}

/** What `customers.list` takes. */
export interface ListCustomersInput {
    /** Only where the name or email contains this. */
    search?: string;
    /** Only on this plan. */
    planId?: string;
    /** How many to return. */
    limit?: number;
    /** nextCursor of the previous page. */
    cursor?: string;
}

/** What `customers.create` takes. */
export interface CreateCustomerInput {
    /** Name. */
    name: string;
    /** Email address. */
    email: string;
    /** First password. */
    password?: string;
    /** Plan id, from listPlans. */
    planId?: string;
    /** When the plan ends. A year from now when left out. */
    planExpiresAt?: string;
}

/** What `customers.update` takes. */
export interface UpdateCustomerInput {
    /** Plan id, from listPlans. */
    planId?: string | null;
    /** When the plan ends. A year from now when a plan is set without it. */
    planExpiresAt?: string;
    /** False stops them signing in and their keys from working. */
    active?: boolean;
}

class Resource {
    constructor(protected readonly http: Http) {}
}

export class AccountApi extends Resource {
    /** Your plan, what it allows, what you have used, and which provider keys are saved. Read it first to learn whether calls can be placed and with which voice engines.
     * Needs the `account:read` permission.
     */
    get(options?: RequestOptions): Promise<Account> {
        return this.http.one('GET', `/account`, undefined, options);
    }
}

export class AgentsApi extends Resource {
    /** Your agents, newest first.
     * Needs the `agents:read` permission.
     */
    list(input: ListAgentsInput = {}, options?: RequestOptions): List<Agent> {
        return this.http.list(`/agents`, input, options);
    }

    /** Makes an agent. It can place calls once it has a phoneNumberId and the provider keys its voice engine needs.
     * Needs the `agents:write` permission.
     */
    create(input: CreateAgentInput, options?: RequestOptions): Promise<Agent> {
        return this.http.one('POST', `/agents`, input, options, true);
    }

    /** One agent with its instructions, voice and abilities.
     * Needs the `agents:read` permission.
     */
    get(agentId: string, options?: RequestOptions): Promise<Agent> {
        return this.http.one('GET', `/agents/${encodeURIComponent(agentId)}`, undefined, options);
    }

    /** Changes only the fields you send. Calls already in progress keep the old settings.
     * Needs the `agents:write` permission.
     */
    update(agentId: string, input: UpdateAgentInput = {}, options?: RequestOptions): Promise<Agent> {
        return this.http.one('PATCH', `/agents/${encodeURIComponent(agentId)}`, input, options);
    }

    /** Removes the agent for good. Numbers it answered stop being answered by it, and campaigns that use it can no longer run. Past calls stay.
     * Needs the `agents:write` permission.
     */
    delete(agentId: string, options?: RequestOptions): Promise<Deleted> {
        return this.http.one('DELETE', `/agents/${encodeURIComponent(agentId)}`, undefined, options);
    }

    /** The public link and the website code people can talk to this agent through, and their limits.
     * Needs the `agents:read` permission.
     */
    getWidget(agentId: string, options?: RequestOptions): Promise<Widget> {
        return this.http.one('GET', `/agents/${encodeURIComponent(agentId)}/widget`, undefined, options);
    }

    /** Turns the public link or website widget on or off, and sets its limits. Visitors' calls run on your provider keys.
     * Needs the `agents:write` permission.
     */
    updateWidget(agentId: string, input: UpdateAgentWidgetInput = {}, options?: RequestOptions): Promise<Widget> {
        return this.http.one('PATCH', `/agents/${encodeURIComponent(agentId)}/widget`, input, options);
    }
}

export class VoicesApi extends Resource {
    /** The voices of one engine, read from the provider with your own key. Empty for twilio_standard, which has one voice per language. On deepgram_agent an ElevenLabs voice id works too.
     * Needs the `agents:read` permission.
     */
    list(input: ListVoicesInput, options?: RequestOptions): List<Voice> {
        return this.http.list(`/voices`, input, options);
    }
}

export class CallsApi extends Resource {
    /** An agent calls a person now. This rings a real phone, uses your carrier and provider accounts, and counts towards your monthly calls. Answers as soon as the call is placed; read it with getCall, or receive the callCompleted event, to learn how it went.
     * Needs the `calls:write` permission.
     */
    create(input: CreateCallInput, options?: RequestOptions): Promise<Call> {
        return this.http.one('POST', `/calls`, input, options, true);
    }

    /** Calls and meetings, newest first, without transcripts. Read one call for what was said.
     * Needs the `calls:read` permission.
     */
    list(input: ListCallsInput = {}, options?: RequestOptions): List<Call> {
        return this.http.list(`/calls`, input, options);
    }

    /** One call with its transcript, analysis, transfers, tools used and problems.
     * Needs the `calls:read` permission.
     */
    get(callId: string, options?: RequestOptions): Promise<CallDetail> {
        return this.http.one('GET', `/calls/${encodeURIComponent(callId)}`, undefined, options);
    }

    /** The audio: MP3 for Twilio calls, WAV for SIP calls. Range requests work.
     * Needs the `calls:read` permission.
     */
    getRecording(callId: string, options?: RequestOptions): Promise<Response> {
        return this.http.file(`/calls/${encodeURIComponent(callId)}/recording`, options);
    }

    /** Hangs up a call in progress, or takes the agent out of a meeting.
     * Needs the `calls:write` permission.
     */
    end(callId: string, options?: RequestOptions): Promise<CallDetail> {
        return this.http.one('POST', `/calls/${encodeURIComponent(callId)}/end`, undefined, options, true);
    }

    /** Writes the summary and judges whether the lead qualified, from the transcript, on your own AI key. A call analysed before comes back as it is.
     * Needs the `calls:write` permission.
     */
    analyze(callId: string, options?: RequestOptions): Promise<CallDetail> {
        return this.http.one('POST', `/calls/${encodeURIComponent(callId)}/analyze`, undefined, options, true);
    }
}

export class LeadsApi extends Resource {
    /** Your leads, newest first.
     * Needs the `leads:read` permission.
     */
    list(input: ListLeadsInput = {}, options?: RequestOptions): List<Lead> {
        return this.http.list(`/leads`, input, options);
    }

    /** Adds a person to call and sends the leadCreated event. It does not check for duplicates: look the number up with listLeads first if that matters.
     * Needs the `leads:write` permission.
     */
    create(input: CreateLeadInput, options?: RequestOptions): Promise<Lead> {
        return this.http.one('POST', `/leads`, input, options, true);
    }

    /** One lead with its fields and tags.
     * Needs the `leads:read` permission.
     */
    get(leadId: string, options?: RequestOptions): Promise<Lead> {
        return this.http.one('GET', `/leads/${encodeURIComponent(leadId)}`, undefined, options);
    }

    /** Changes only what you send. Within fields, names you leave out are kept and null removes one. tags replaces the list.
     * Needs the `leads:write` permission.
     */
    update(leadId: string, input: UpdateLeadInput = {}, options?: RequestOptions): Promise<Lead> {
        return this.http.one('PATCH', `/leads/${encodeURIComponent(leadId)}`, input, options);
    }

    /** Removes the lead for good. Past calls with them stay.
     * Needs the `leads:write` permission.
     */
    delete(leadId: string, options?: RequestOptions): Promise<Deleted> {
        return this.http.one('DELETE', `/leads/${encodeURIComponent(leadId)}`, undefined, options);
    }

    /** Adds up to 1,000 leads in one request, all or none. It sends no leadCreated events.
     * Needs the `leads:write` permission.
     */
    createMany(input: CreateLeadsInput, options?: RequestOptions): Promise<LeadBatch> {
        return this.http.one('POST', `/leads/batch`, input, options, true);
    }
}

export class CampaignsApi extends Resource {
    /** Your campaigns, newest first.
     * Needs the `campaigns:read` permission.
     */
    list(input: ListCampaignsInput = {}, options?: RequestOptions): List<Campaign> {
        return this.http.list(`/campaigns`, input, options);
    }

    /** Puts leads in a list for one agent. Nobody is called until startCampaign, unless you set scheduledAt: then it starts by itself.
     * Needs the `campaigns:write` permission.
     */
    create(input: CreateCampaignInput, options?: RequestOptions): Promise<CampaignDetail> {
        return this.http.one('POST', `/campaigns`, input, options, true);
    }

    /** One campaign with the results of its current run. Use listCalls with its campaignId for each call.
     * Needs the `campaigns:read` permission.
     */
    get(campaignId: string, options?: RequestOptions): Promise<CampaignDetail> {
        return this.http.one('GET', `/campaigns/${encodeURIComponent(campaignId)}`, undefined, options);
    }

    /** Changes only what you send. A running campaign has to be stopped first. Setting scheduledAt makes it start by itself; null cancels that.
     * Needs the `campaigns:write` permission.
     */
    update(campaignId: string, input: UpdateCampaignInput = {}, options?: RequestOptions): Promise<CampaignDetail> {
        return this.http.one('PATCH', `/campaigns/${encodeURIComponent(campaignId)}`, input, options);
    }

    /** Removes the campaign for good. Its leads and past calls stay. A running campaign has to be stopped first.
     * Needs the `campaigns:write` permission.
     */
    delete(campaignId: string, options?: RequestOptions): Promise<Deleted> {
        return this.http.one('DELETE', `/campaigns/${encodeURIComponent(campaignId)}`, undefined, options);
    }

    /** Starts calling every lead in the campaign now. This rings real phones, uses your carrier and provider accounts, and counts towards your monthly calls. Starting one that has finished calls everyone again.
     * Needs the `campaigns:write` permission.
     */
    start(campaignId: string, options?: RequestOptions): Promise<CampaignDetail> {
        return this.http.one('POST', `/campaigns/${encodeURIComponent(campaignId)}/start`, undefined, options, true);
    }

    /** Stops calling and hangs up this campaign's calls in progress.
     * Needs the `campaigns:write` permission.
     */
    stop(campaignId: string, options?: RequestOptions): Promise<CampaignDetail> {
        return this.http.one('POST', `/campaigns/${encodeURIComponent(campaignId)}/stop`, undefined, options, true);
    }

    /** Makes a new campaign with the same agent, leads and settings. It does not start.
     * Needs the `campaigns:write` permission.
     */
    duplicate(campaignId: string, options?: RequestOptions): Promise<CampaignDetail> {
        return this.http.one('POST', `/campaigns/${encodeURIComponent(campaignId)}/duplicate`, undefined, options, true);
    }
}

export class AppointmentsApi extends Resource {
    /** Appointments by start time, soonest first. Pass from to leave out the past.
     * Needs the `appointments:read` permission.
     */
    list(input: ListAppointmentsInput = {}, options?: RequestOptions): List<Appointment> {
        return this.http.list(`/appointments`, input, options);
    }

    /** Books a time for a lead, adds it to the connected calendar and sends the appointmentBooked event, with any confirmations you have switched on. Any time can be booked: use listFreeSlots to stay inside opening hours.
     * Needs the `appointments:write` permission.
     */
    create(input: CreateAppointmentInput, options?: RequestOptions): Promise<Appointment> {
        return this.http.one('POST', `/appointments`, input, options, true);
    }

    /** One appointment.
     * Needs the `appointments:read` permission.
     */
    get(appointmentId: string, options?: RequestOptions): Promise<Appointment> {
        return this.http.one('GET', `/appointments/${encodeURIComponent(appointmentId)}`, undefined, options);
    }

    /** Changes only what you send. Set status to canceled to cancel: the calendar entry goes and the appointmentCanceled event is sent.
     * Needs the `appointments:write` permission.
     */
    update(appointmentId: string, input: UpdateAppointmentInput = {}, options?: RequestOptions): Promise<Appointment> {
        return this.http.one('PATCH', `/appointments/${encodeURIComponent(appointmentId)}`, input, options);
    }

    /** Removes the appointment for good, canceling it first if it was still to come. To keep a record, cancel it with updateAppointment instead.
     * Needs the `appointments:write` permission.
     */
    delete(appointmentId: string, options?: RequestOptions): Promise<Deleted> {
        return this.http.one('DELETE', `/appointments/${encodeURIComponent(appointmentId)}`, undefined, options);
    }

    /** Opening hours nobody has booked, from now on. Empty when no opening hours are set.
     * Needs the `appointments:read` permission.
     */
    listFreeSlots(input: ListFreeSlotsInput = {}, options?: RequestOptions): List<FreeSlot> {
        return this.http.list(`/availability/free-slots`, input, options);
    }

    /** The weekly slots agents book into.
     * Needs the `appointments:read` permission.
     */
    getAvailability(options?: RequestOptions): Promise<Availability> {
        return this.http.one('GET', `/availability`, undefined, options);
    }

    /** Replaces all opening hours. Each entry is one slot that can be booked once, so split a day into slots of the length you want. They are read in your account's time zone.
     * Needs the `appointments:write` permission.
     */
    setAvailability(input: SetAvailabilityInput, options?: RequestOptions): Promise<Availability> {
        return this.http.one('PUT', `/availability`, input, options);
    }
}

export class KnowledgeBasesApi extends Resource {
    /** Your knowledge bases, newest first.
     * Needs the `knowledge:read` permission.
     */
    list(input: ListKnowledgeBasesInput = {}, options?: RequestOptions): List<KnowledgeBase> {
        return this.http.list(`/knowledge-bases`, input, options);
    }

    /** Facts for agents to answer from. Give it to an agent with updateAgent. Agents read all of it on every call, so keep it to what callers ask.
     * Needs the `knowledge:write` permission.
     */
    create(input: CreateKnowledgeBaseInput, options?: RequestOptions): Promise<KnowledgeBase> {
        return this.http.one('POST', `/knowledge-bases`, input, options, true);
    }

    /** One knowledge base with everything in it.
     * Needs the `knowledge:read` permission.
     */
    get(knowledgeBaseId: string, options?: RequestOptions): Promise<KnowledgeBase> {
        return this.http.one('GET', `/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}`, undefined, options);
    }

    /** Changes only what you send. Agents use it from their next call.
     * Needs the `knowledge:write` permission.
     */
    update(knowledgeBaseId: string, input: UpdateKnowledgeBaseInput = {}, options?: RequestOptions): Promise<KnowledgeBase> {
        return this.http.one('PATCH', `/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}`, input, options);
    }

    /** Removes it for good and takes it off the agents that use it.
     * Needs the `knowledge:write` permission.
     */
    delete(knowledgeBaseId: string, options?: RequestOptions): Promise<Deleted> {
        return this.http.one('DELETE', `/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}`, undefined, options);
    }

    /** Reads one public page and writes a knowledge base from it, on your OpenRouter key. Takes up to a minute. Check the result before giving it to an agent.
     * Needs the `knowledge:write` permission.
     */
    import(input: ImportKnowledgeBaseInput, options?: RequestOptions): Promise<KnowledgeBase> {
        return this.http.one('POST', `/knowledge-bases/import`, input, options, true);
    }
}

export class PhoneNumbersApi extends Resource {
    /** Numbers agents call from and answer, newest first.
     * Needs the `telephony:read` permission.
     */
    list(input: ListPhoneNumbersInput = {}, options?: RequestOptions): List<PhoneNumber> {
        return this.http.list(`/phone-numbers`, input, options);
    }

    /** Adds a number you already have with Twilio or a SIP carrier. It does not buy one. For incoming Twilio calls, point the number's voice webhook here as the dashboard shows.
     * Needs the `telephony:write` permission.
     */
    create(input: CreatePhoneNumberInput, options?: RequestOptions): Promise<PhoneNumber> {
        return this.http.one('POST', `/phone-numbers`, input, options, true);
    }

    /** One phone number.
     * Needs the `telephony:read` permission.
     */
    get(phoneNumberId: string, options?: RequestOptions): Promise<PhoneNumber> {
        return this.http.one('GET', `/phone-numbers/${encodeURIComponent(phoneNumberId)}`, undefined, options);
    }

    /** Changes only what you send. Set inboundAgentId to choose who answers.
     * Needs the `telephony:write` permission.
     */
    update(phoneNumberId: string, input: UpdatePhoneNumberInput = {}, options?: RequestOptions): Promise<PhoneNumber> {
        return this.http.one('PATCH', `/phone-numbers/${encodeURIComponent(phoneNumberId)}`, input, options);
    }

    /** Takes the number out of this account. It stays yours with the carrier. Agents stop answering it and calling from it.
     * Needs the `telephony:write` permission.
     */
    delete(phoneNumberId: string, options?: RequestOptions): Promise<Deleted> {
        return this.http.one('DELETE', `/phone-numbers/${encodeURIComponent(phoneNumberId)}`, undefined, options);
    }
}

export class SipTrunksApi extends Resource {
    /** Connections to SIP carriers, newest first.
     * Needs the `telephony:read` permission.
     */
    list(input: ListSipTrunksInput = {}, options?: RequestOptions): List<SipTrunk> {
        return this.http.list(`/sip-trunks`, input, options);
    }

    /** Connects a SIP carrier. Add its numbers with createPhoneNumber, then check it with testSipTrunk.
     * Needs the `telephony:write` permission.
     */
    create(input: CreateSipTrunkInput, options?: RequestOptions): Promise<SipTrunk> {
        return this.http.one('POST', `/sip-trunks`, input, options, true);
    }

    /** One SIP trunk.
     * Needs the `telephony:read` permission.
     */
    get(sipTrunkId: string, options?: RequestOptions): Promise<SipTrunk> {
        return this.http.one('GET', `/sip-trunks/${encodeURIComponent(sipTrunkId)}`, undefined, options);
    }

    /** Changes only what you send. An empty password removes the saved one.
     * Needs the `telephony:write` permission.
     */
    update(sipTrunkId: string, input: UpdateSipTrunkInput = {}, options?: RequestOptions): Promise<SipTrunk> {
        return this.http.one('PATCH', `/sip-trunks/${encodeURIComponent(sipTrunkId)}`, input, options);
    }

    /** Removes the carrier connection for good. Remove or move the numbers on it first.
     * Needs the `telephony:write` permission.
     */
    delete(sipTrunkId: string, options?: RequestOptions): Promise<Deleted> {
        return this.http.one('DELETE', `/sip-trunks/${encodeURIComponent(sipTrunkId)}`, undefined, options);
    }

    /** Checks whether the carrier answers. No call is placed. Some carriers ignore this and still work.
     * Needs the `telephony:write` permission.
     */
    test(sipTrunkId: string, options?: RequestOptions): Promise<SipTrunkTest> {
        return this.http.one('POST', `/sip-trunks/${encodeURIComponent(sipTrunkId)}/test`, undefined, options, true);
    }
}

export class ToolsApi extends Resource {
    /** HTTP requests your agents can make during calls, newest first.
     * Needs the `tools:read` permission.
     */
    list(input: ListToolsInput = {}, options?: RequestOptions): List<Tool> {
        return this.http.list(`/tools`, input, options);
    }

    /** An HTTP request an agent can make during a call, such as looking up an order. Try it with testTool, then give it to an agent with updateAgent.
     * Needs the `tools:write` permission.
     */
    create(input: CreateToolInput, options?: RequestOptions): Promise<Tool> {
        return this.http.one('POST', `/tools`, input, options, true);
    }

    /** One tool.
     * Needs the `tools:read` permission.
     */
    get(toolId: string, options?: RequestOptions): Promise<Tool> {
        return this.http.one('GET', `/tools/${encodeURIComponent(toolId)}`, undefined, options);
    }

    /** Changes only what you send.
     * Needs the `tools:write` permission.
     */
    update(toolId: string, input: UpdateToolInput = {}, options?: RequestOptions): Promise<Tool> {
        return this.http.one('PATCH', `/tools/${encodeURIComponent(toolId)}`, input, options);
    }

    /** Removes it for good and takes it off the agents that use it.
     * Needs the `tools:write` permission.
     */
    delete(toolId: string, options?: RequestOptions): Promise<Deleted> {
        return this.http.one('DELETE', `/tools/${encodeURIComponent(toolId)}`, undefined, options);
    }

    /** Makes the real request once with the values you give and shows what an agent would hear back.
     * Needs the `tools:write` permission.
     */
    test(toolId: string, input: TestToolInput = {}, options?: RequestOptions): Promise<ToolTest> {
        return this.http.one('POST', `/tools/${encodeURIComponent(toolId)}/test`, input, options, true);
    }
}

export class ConnectedAppsApi extends Resource {
    /** Other apps agents can use during calls. Connect one in the dashboard, then give it to an agent with updateAgent.
     * Needs the `tools:read` permission.
     */
    list(input: ListConnectedAppsInput = {}, options?: RequestOptions): List<ConnectedApp> {
        return this.http.list(`/connected-apps`, input, options);
    }
}

export class MeetingsApi extends Resource {
    /** An agent joins a Zoom, Google Meet or Teams meeting as a participant everyone can see and hear. Needs an Attendee account connected in the dashboard, and counts as a call.
     * Needs the `meetings:write` permission.
     */
    create(input: CreateMeetingInput, options?: RequestOptions): Promise<Meeting> {
        return this.http.one('POST', `/meetings`, input, options, true);
    }

    /** Meetings agents were sent to, newest first.
     * Needs the `meetings:read` permission.
     */
    list(input: ListMeetingsInput = {}, options?: RequestOptions): List<Meeting> {
        return this.http.list(`/meetings`, input, options);
    }

    /** One meeting and where the agent is. Its transcript is getCall with the same id.
     * Needs the `meetings:read` permission.
     */
    get(meetingId: string, options?: RequestOptions): Promise<Meeting> {
        return this.http.one('GET', `/meetings/${encodeURIComponent(meetingId)}`, undefined, options);
    }

    /** Takes the agent out of the meeting now.
     * Needs the `meetings:write` permission.
     */
    leave(meetingId: string, options?: RequestOptions): Promise<Meeting> {
        return this.http.one('POST', `/meetings/${encodeURIComponent(meetingId)}/leave`, undefined, options, true);
    }
}

export class WhatsappApi extends Resource {
    /** Connected WhatsApp numbers. Connect one in the dashboard.
     * Needs the `whatsapp:read` permission.
     */
    listNumbers(input: ListWhatsAppNumbersInput = {}, options?: RequestOptions): List<WhatsAppNumber> {
        return this.http.list(`/whatsapp/numbers`, input, options);
    }

    /** Templates of one number. Only APPROVED ones can be sent.
     * Needs the `whatsapp:read` permission.
     */
    listTemplates(input: ListWhatsAppTemplatesInput, options?: RequestOptions): List<WhatsAppTemplate> {
        return this.http.list(`/whatsapp/templates`, input, options);
    }

    /** Sends a template to Meta for approval, which can take from minutes to a day.
     * Needs the `whatsapp:write` permission.
     */
    createTemplate(input: CreateWhatsAppTemplateInput, options?: RequestOptions): Promise<WhatsAppTemplate> {
        return this.http.one('POST', `/whatsapp/templates`, input, options, true);
    }

    /** Sends to a real person, now or at sendAt. Free text works only within 24 hours of their last message; otherwise use an approved template.
     * Needs the `whatsapp:write` permission.
     */
    sendMessage(input: SendWhatsAppMessageInput, options?: RequestOptions): Promise<WhatsAppSendResult> {
        return this.http.one('POST', `/whatsapp/messages`, input, options, true);
    }

    /** Chats, most recently active first.
     * Needs the `whatsapp:read` permission.
     */
    listConversations(input: ListWhatsAppConversationsInput = {}, options?: RequestOptions): List<WhatsAppConversation> {
        return this.http.list(`/whatsapp/conversations`, input, options);
    }

    /** One chat with its latest 200 messages.
     * Needs the `whatsapp:read` permission.
     */
    getConversation(conversationId: string, options?: RequestOptions): Promise<WhatsAppConversationDetail> {
        return this.http.one('GET', `/whatsapp/conversations/${encodeURIComponent(conversationId)}`, undefined, options);
    }

    /** Messages with a send time, newest first.
     * Needs the `whatsapp:read` permission.
     */
    listScheduledMessages(input: ListScheduledWhatsAppMessagesInput = {}, options?: RequestOptions): List<ScheduledWhatsAppMessage> {
        return this.http.list(`/whatsapp/scheduled-messages`, input, options);
    }

    /** Stops a message that has not gone yet.
     * Needs the `whatsapp:write` permission.
     */
    cancelScheduledMessage(scheduledMessageId: string, options?: RequestOptions): Promise<Deleted> {
        return this.http.one('DELETE', `/whatsapp/scheduled-messages/${encodeURIComponent(scheduledMessageId)}`, undefined, options);
    }
}

export class WebhookApi extends Resource {
    /** Where events are sent and which ones.
     * Needs the `webhooks:read` permission.
     */
    get(options?: RequestOptions): Promise<Webhook> {
        return this.http.one('GET', `/webhook`, undefined, options);
    }

    /** Chooses where events are sent and which ones. Every event on the account goes there, call details included.
     * Needs the `webhooks:write` permission.
     */
    update(input: UpdateWebhookInput = {}, options?: RequestOptions): Promise<Webhook> {
        return this.http.one('PATCH', `/webhook`, input, options);
    }

    /** Sends one made-up event, marked isTest, and shows how your server answered.
     * Needs the `webhooks:write` permission.
     */
    test(input: TestWebhookInput = {}, options?: RequestOptions): Promise<ToolTest> {
        return this.http.one('POST', `/webhook/test`, input, options, true);
    }

    /** Replaces the key events and tool requests are signed with, and returns the new one. The old one stops being used at once.
     * Needs the `webhooks:write` permission.
     */
    rotateSecret(options?: RequestOptions): Promise<WebhookSecret> {
        return this.http.one('POST', `/webhook/rotate-secret`, undefined, options);
    }
}

export class CustomersApi extends Resource {
    /** Everyone with an account on this platform, newest first.
     * Needs the `platform:read` permission.
     */
    list(input: ListCustomersInput = {}, options?: RequestOptions): List<Customer> {
        return this.http.list(`/platform/customers`, input, options);
    }

    /** Opens an account, for example when someone buys on your own site. Without a password they choose one with "Forgot password" on the sign-in page. No email is sent.
     * Needs the `platform:write` permission.
     */
    create(input: CreateCustomerInput, options?: RequestOptions): Promise<Customer> {
        return this.http.one('POST', `/platform/customers`, input, options, true);
    }

    /** One customer and their plan.
     * Needs the `platform:read` permission.
     */
    get(customerId: string, options?: RequestOptions): Promise<Customer> {
        return this.http.one('GET', `/platform/customers/${encodeURIComponent(customerId)}`, undefined, options);
    }

    /** Puts a customer on a plan (null takes them off it), moves its end date, or switches their account off and on. No payment is taken or refunded.
     * Needs the `platform:write` permission.
     */
    update(customerId: string, input: UpdateCustomerInput = {}, options?: RequestOptions): Promise<Customer> {
        return this.http.one('PATCH', `/platform/customers/${encodeURIComponent(customerId)}`, input, options);
    }
}

export class PlansApi extends Resource {
    /** The plans customers can be on.
     * Needs the `platform:read` permission.
     */
    list(options?: RequestOptions): List<Plan> {
        return this.http.list(`/platform/plans`, undefined, options);
    }
}

export class Api {
    readonly account: AccountApi;
    readonly agents: AgentsApi;
    readonly voices: VoicesApi;
    readonly calls: CallsApi;
    readonly leads: LeadsApi;
    readonly campaigns: CampaignsApi;
    readonly appointments: AppointmentsApi;
    readonly knowledgeBases: KnowledgeBasesApi;
    readonly phoneNumbers: PhoneNumbersApi;
    readonly sipTrunks: SipTrunksApi;
    readonly tools: ToolsApi;
    readonly connectedApps: ConnectedAppsApi;
    readonly meetings: MeetingsApi;
    readonly whatsapp: WhatsappApi;
    readonly webhook: WebhookApi;
    readonly customers: CustomersApi;
    readonly plans: PlansApi;

    constructor(http: Http) {
        this.account = new AccountApi(http);
        this.agents = new AgentsApi(http);
        this.voices = new VoicesApi(http);
        this.calls = new CallsApi(http);
        this.leads = new LeadsApi(http);
        this.campaigns = new CampaignsApi(http);
        this.appointments = new AppointmentsApi(http);
        this.knowledgeBases = new KnowledgeBasesApi(http);
        this.phoneNumbers = new PhoneNumbersApi(http);
        this.sipTrunks = new SipTrunksApi(http);
        this.tools = new ToolsApi(http);
        this.connectedApps = new ConnectedAppsApi(http);
        this.meetings = new MeetingsApi(http);
        this.whatsapp = new WhatsappApi(http);
        this.webhook = new WebhookApi(http);
        this.customers = new CustomersApi(http);
        this.plans = new PlansApi(http);
    }
}
