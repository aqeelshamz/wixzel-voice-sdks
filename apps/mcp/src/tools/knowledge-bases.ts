import { z } from 'zod/v4';
import { annotate, compact, defineTool } from '../tooling.js';
import { id, pagination } from '../schemas.js';

const kbFields = {
    name: z.string().min(1),
    description: z.string().optional().describe('What this knowledge base covers, for your own reference.'),
    basic_info: z.string().optional().describe('Free text the agent should know: hours, address, pricing, policies.'),
    faqs: z
        .array(z.object({ question: z.string(), answer: z.string() }))
        .optional()
        .describe('Question/answer pairs the agent can answer verbatim.'),
    other_info: z.string().optional().describe('Anything else, free text.'),
    source_url: z.string().url().max(2048).optional().describe('The website the content came from, e.g. the source_url of an import_knowledge_base draft.'),
};

export const knowledgeBaseTools = [
    defineTool({
        name: 'list_knowledge_bases',
        endpoint: 'GET /v1/knowledge-bases',
        title: 'List knowledge bases',
        description: 'List knowledge bases. Attach one to an agent with knowledge_base_id on create_agent or update_agent.',
        input: { ...pagination },
        annotations: annotate.read,
        scope: 'knowledge_bases:read',
        handler: (client, args) => client.get('/v1/knowledge-bases', args),
    }),
    defineTool({
        name: 'get_knowledge_base',
        endpoint: 'GET /v1/knowledge-bases/{id}',
        title: 'Retrieve a knowledge base',
        description: 'Fetch one knowledge base with its full content.',
        input: { id },
        annotations: annotate.read,
        scope: 'knowledge_bases:read',
        handler: (client, { id }) => client.get(`/v1/knowledge-bases/${encodeURIComponent(id)}`),
    }),
    defineTool({
        name: 'create_knowledge_base',
        endpoint: 'POST /v1/knowledge-bases',
        title: 'Create a knowledge base',
        description: 'Create a knowledge base of facts and FAQs an agent can draw on during calls.',
        input: kbFields,
        annotations: annotate.write,
        scope: 'knowledge_bases:write',
        handler: (client, args) => client.post('/v1/knowledge-bases', compact(args)),
    }),
    defineTool({
        name: 'import_knowledge_base',
        endpoint: 'POST /v1/knowledge-bases/import',
        title: 'Draft a knowledge base from a website',
        description:
            'Read a business\'s website (home page and up to three linked pages) and return a draft knowledge base: basic_info, up to ' +
            '15 faqs and other_info. Nothing is saved: show the draft to the user, fix what is wrong, then save it with ' +
            'create_knowledge_base (pass source_url along). Takes 10 to 60 seconds. Not charged; 5, then one a minute.',
        input: { url: z.string().url().max(2048).describe('The website to read, e.g. https://example.com') },
        annotations: { ...annotate.read, openWorldHint: true },
        scope: 'knowledge_bases:write',
        handler: (client, args) => client.post('/v1/knowledge-bases/import', args),
    }),
    defineTool({
        name: 'import_knowledge_file',
        endpoint: 'POST /v1/knowledge-bases/import-file',
        title: 'Draft a knowledge base from a document',
        description:
            'Fetch one document from a public link (PDF, DOCX, TXT, MD, CSV or HTML, up to 10 MB) and return a draft knowledge ' +
            'base: basic_info, faqs and other_info, like import_knowledge_base does for a website. Nothing is saved: show the ' +
            'draft to the user, then save it with create_knowledge_base. This tool cannot upload files; for a file on disk, use ' +
            'the dashboard or the SDKs. To make a long document searchable during calls instead, use add_knowledge_file.',
        input: { url: z.string().url().max(2048).describe('A public link to the document, e.g. https://example.com/menu.pdf') },
        annotations: { ...annotate.read, openWorldHint: true },
        scope: 'knowledge_bases:write',
        handler: (client, args) => client.post('/v1/knowledge-bases/import-file', args),
    }),
    defineTool({
        name: 'list_knowledge_files',
        endpoint: 'GET /v1/knowledge-bases/{id}/files',
        title: 'List a knowledge base\'s files',
        description: 'The documents in a knowledge base, newest first, each with its status: processing, ready or failed (with the reason).',
        input: { id },
        annotations: annotate.read,
        scope: 'knowledge_bases:read',
        handler: (client, { id }) => client.get(`/v1/knowledge-bases/${encodeURIComponent(id)}/files`),
    }),
    defineTool({
        name: 'add_knowledge_file',
        endpoint: 'POST /v1/knowledge-bases/{id}/files',
        title: 'Add a document to a knowledge base',
        description:
            'Fetch a file from a public link and add it to a knowledge base: price lists, menus, manuals, policies. ' +
            'PDF, DOCX, TXT, MD, CSV or HTML, up to 10 MB; at most 20 documents per knowledge base. Images (JPEG, PNG, up to 5 MB) ' +
            'and videos (MP4, up to 16 MB) can be added too, for agents to send on WhatsApp; they need a description. It comes back processing and ' +
            'is usually ready within seconds (check with get_knowledge_file). Agents using this knowledge base then search it ' +
            'during calls with their built-in search_knowledge tool, and can send it on WhatsApp when their WhatsApp tools are on. ' +
            'This tool cannot upload files; for a file on disk, use the dashboard or the SDKs.',
        input: {
            id,
            url: z.string().url().max(2048).describe('A public link to the document, e.g. https://example.com/menu.pdf'),
            name: z.string().min(1).max(200).optional().describe('What to call it. Defaults to the file name in the link.'),
            description: z.string().max(1000).optional().describe('What it is or shows. Required for an image or video.'),
        },
        annotations: { ...annotate.write, openWorldHint: true },
        scope: 'knowledge_bases:write',
        handler: (client, { id, ...rest }) =>
            client.post(`/v1/knowledge-bases/${encodeURIComponent(id)}/files`, compact(rest)),
    }),
    defineTool({
        name: 'get_knowledge_file',
        endpoint: 'GET /v1/knowledge-bases/{id}/files/{fileId}',
        title: 'Retrieve a knowledge base file',
        description: 'Fetch one file\'s status, page count and how many passages agents can search.',
        input: { id, file_id: z.string().min(1).describe('The file\'s id, from list_knowledge_files or add_knowledge_file.') },
        annotations: annotate.read,
        scope: 'knowledge_bases:read',
        handler: (client, { id, file_id }) =>
            client.get(`/v1/knowledge-bases/${encodeURIComponent(id)}/files/${encodeURIComponent(file_id)}`),
    }),
    defineTool({
        name: 'delete_knowledge_file',
        endpoint: 'DELETE /v1/knowledge-bases/{id}/files/{fileId}',
        title: 'Remove a knowledge base file',
        description: 'Remove a document from a knowledge base. Agents can no longer find what was in it. Not reversible.',
        input: { id, file_id: z.string().min(1).describe('The file\'s id.') },
        annotations: annotate.destructive,
        scope: 'knowledge_bases:write',
        handler: async (client, { id, file_id }) => {
            await client.delete(`/v1/knowledge-bases/${encodeURIComponent(id)}/files/${encodeURIComponent(file_id)}`);
            return { deleted: true, id: file_id };
        },
    }),
    defineTool({
        name: 'update_knowledge_base',
        endpoint: 'PATCH /v1/knowledge-bases/{id}',
        title: 'Update a knowledge base',
        description: 'Change a knowledge base. Only the fields you send are changed. Sending faqs replaces the whole list.',
        input: { id, ...kbFields, name: kbFields.name.optional() },
        annotations: annotate.overwrite,
        scope: 'knowledge_bases:write',
        handler: (client, { id, ...rest }) =>
            client.patch(`/v1/knowledge-bases/${encodeURIComponent(id)}`, compact(rest)),
    }),
    defineTool({
        name: 'delete_knowledge_base',
        endpoint: 'DELETE /v1/knowledge-bases/{id}',
        title: 'Delete a knowledge base',
        description: 'Permanently delete a knowledge base. Agents using it are left with none and answer without it. Not reversible.',
        input: { id },
        annotations: annotate.destructive,
        scope: 'knowledge_bases:write',
        handler: async (client, { id }) => {
            await client.delete(`/v1/knowledge-bases/${encodeURIComponent(id)}`);
            return { deleted: true, id };
        },
    }),
];
