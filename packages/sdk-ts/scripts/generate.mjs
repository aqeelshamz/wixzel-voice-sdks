// Writes src/api.ts from the API's own list of operations (backend/api/registry.js), so a method
// exists for every endpoint and cannot disagree with it.
//   node scripts/generate.mjs           write it
//   node scripts/generate.mjs --check   fail when it is out of date
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:1/none'; // never connected to
const { buildDocument } = createRequire(import.meta.url)('../../../backend/api/openapi.js');
const doc = buildDocument({ title: 'Wixzel Voice', server: '', version: 'v1' });
const out = new URL('../src/api.ts', import.meta.url);

// Operation → resource.method. A new operation without a line here stops the build.
const crud = (resource, One, Many = `${One}s`, ops = 'list create get update delete') => Object.fromEntries(ops.split(' ').map((m) => [`${m}${m === 'list' ? Many : One}`, `${resource}.${m}`]));
const NAMES = {
    getAccount: 'account.get',
    ...crud('agents', 'Agent'), getAgentWidget: 'agents.getWidget', updateAgentWidget: 'agents.updateWidget', listVoices: 'voices.list',
    ...crud('calls', 'Call', 'Calls', 'list create get'), getCallRecording: 'calls.getRecording', endCall: 'calls.end', analyzeCall: 'calls.analyze',
    ...crud('leads', 'Lead'), createLeads: 'leads.createMany',
    ...crud('campaigns', 'Campaign'), startCampaign: 'campaigns.start', stopCampaign: 'campaigns.stop', duplicateCampaign: 'campaigns.duplicate',
    ...crud('appointments', 'Appointment'), listFreeSlots: 'appointments.listFreeSlots', getAvailability: 'appointments.getAvailability', setAvailability: 'appointments.setAvailability',
    ...crud('knowledgeBases', 'KnowledgeBase'), importKnowledgeBase: 'knowledgeBases.import',
    ...crud('phoneNumbers', 'PhoneNumber'),
    ...crud('sipTrunks', 'SipTrunk'), testSipTrunk: 'sipTrunks.test',
    ...crud('tools', 'Tool'), testTool: 'tools.test', listConnectedApps: 'connectedApps.list',
    ...crud('meetings', 'Meeting', 'Meetings', 'list create get'), leaveMeeting: 'meetings.leave',
    listWhatsAppNumbers: 'whatsapp.listNumbers', listWhatsAppTemplates: 'whatsapp.listTemplates', createWhatsAppTemplate: 'whatsapp.createTemplate', sendWhatsAppMessage: 'whatsapp.sendMessage',
    listWhatsAppConversations: 'whatsapp.listConversations', getWhatsAppConversation: 'whatsapp.getConversation',
    listScheduledWhatsAppMessages: 'whatsapp.listScheduledMessages', cancelScheduledWhatsAppMessage: 'whatsapp.cancelScheduledMessage',
    getWebhook: 'webhook.get', updateWebhook: 'webhook.update', testWebhook: 'webhook.test', rotateWebhookSecret: 'webhook.rotateSecret',
    ...crud('customers', 'Customer', 'Customers', 'list create get update'), listPlans: 'plans.list',
};

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const doc_ = (text, pad) => text ? `${pad}/** ${text.trim().replace(/\*\//g, '* /').replace(/\n+/g, `\n${pad} * `)}${text.includes('\n') ? `\n${pad} ` : ' '}*/\n` : '';
const key = (k) => (/^[\w$]+$/.test(k) ? k : JSON.stringify(k));

/** JSON Schema → TypeScript. Covers what the API uses and stops on anything else. */
function ts(s, pad = '') {
    if (s.$ref) return s.$ref.split('/').at(-1);
    if (s.const !== undefined) return JSON.stringify(s.const);
    if (s.enum) return s.enum.map((v) => JSON.stringify(v)).join(' | ');
    const any = s.anyOf || s.oneOf;
    if (any) return any.map((x) => ts(x, pad)).join(' | ');
    if (Array.isArray(s.type)) return s.type.map((type) => ts({ ...s, type }, pad)).join(' | ');
    switch (s.type) {
        case 'string': return 'string';
        case 'integer': case 'number': return 'number';
        case 'boolean': return 'boolean';
        case 'null': return 'null';
        case 'array': { const t = s.items ? ts(s.items, pad) : 'unknown'; return / \| |\n|{/.test(t) ? `Array<${t}>` : `${t}[]`; }
        case 'object': {
            const props = Object.entries(s.properties || {});
            if (!props.length) return `Record<string, ${s.additionalProperties && s.additionalProperties !== true ? ts(s.additionalProperties, pad) : 'unknown'}>`;
            const inner = `${pad}    `;
            return `{\n${props.map(([k, v]) => `${doc_(v.description, inner)}${inner}${key(k)}${(s.required || []).includes(k) ? '' : '?'}: ${ts(v, inner)};`).join('\n')}\n${pad}}`;
        }
        case undefined: return 'unknown';
        default: throw new Error(`Unknown schema: ${JSON.stringify(s)}`);
    }
}

const resources = {}, inputs = [], used = new Set();
for (const [path, methods] of Object.entries(doc.paths)) {
    for (const [verb, op] of Object.entries(methods)) {
        const name = NAMES[op.operationId];
        if (!name) throw new Error(`${op.operationId} has no name in scripts/generate.mjs`);
        used.add(op.operationId);
        const [resource, method] = name.split('.');
        const params = (op.parameters || []).filter((p) => p.name);
        const ids = params.filter((p) => p.in === 'path').map((p) => p.name);
        const query = params.filter((p) => p.in === 'query');
        const body = op.requestBody?.content['application/json'].schema;
        const schema = body || (query.length ? { type: 'object', properties: Object.fromEntries(query.map((p) => [p.name, { ...p.schema, description: p.description }])), required: query.filter((p) => p.required).map((p) => p.name) } : null);
        const Input = `${cap(op.operationId)}Input`;
        if (schema) inputs.push(`${doc_(`What \`${name}\` takes.`, '')}export interface ${Input} ${ts(schema)}\n`);
        const result = (op.responses['200'] || op.responses['201']).content['application/json']?.schema.properties.data;
        const idempotent = (op.parameters || []).some((p) => p.$ref);
        const needed = schema?.required?.length > 0;
        const url = '`' + path.replace(/\{(\w+)\}/g, (_, p) => `\${encodeURIComponent(${p})}`) + '`';
        const args = [...ids.map((p) => `${p}: string`), ...(schema ? [needed ? `input: ${Input}` : `input: ${Input} = {}`] : []), 'options?: RequestOptions'].join(', ');
        const sent = schema ? 'input' : 'undefined';
        const call = !result ? `Promise<Response> {\n        return this.http.file(${url}, options);`
            : result.type === 'array' ? `List<${ts(result.items)}> {\n        return this.http.list(${url}, ${sent}, options);`
                : `Promise<${ts(result)}> {\n        return this.http.one('${verb.toUpperCase()}', ${url}, ${sent}, options${idempotent ? ', true' : ''});`;
        const about = op.description.replace(/ (MCP tool: .*|REST only\.)$/, '');
        (resources[resource] ??= []).push(`${doc_(about, '    ')}    ${method}(${args}): ${call}\n    }`);
    }
}
const stale = Object.keys(NAMES).filter((id) => !used.has(id));
if (stale.length) throw new Error(`Not in the API any more: ${stale.join(', ')}`);

const code = `// Made by scripts/generate.mjs from the API itself. Do not edit by hand.
import type { Http, List, RequestOptions } from './http.js';

${Object.entries(doc.components.schemas).filter(([n]) => n !== 'Error').map(([n, s]) => `${doc_(s.description, '')}export interface ${n} ${ts(s)}\n`).join('\n')}
${inputs.join('\n')}
class Resource {
    constructor(protected readonly http: Http) {}
}

${Object.entries(resources).map(([r, methods]) => `export class ${cap(r)}Api extends Resource {\n${methods.join('\n\n')}\n}\n`).join('\n')}
export class Api {
${Object.keys(resources).map((r) => `    readonly ${r}: ${cap(r)}Api;`).join('\n')}

    constructor(http: Http) {
${Object.keys(resources).map((r) => `        this.${r} = new ${cap(r)}Api(http);`).join('\n')}
    }
}
`;
if (process.argv.includes('--check')) {
    if (readFileSync(out, 'utf8') !== code) { console.error('src/api.ts is out of date. Run: npm run generate'); process.exit(1); }
    console.log('src/api.ts matches the API');
} else {
    writeFileSync(out, code);
    console.log(`${used.size} methods in ${Object.keys(resources).length} groups`);
}
process.exit(0);
