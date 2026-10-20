import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type { AddKnowledgeFile, CreateKnowledgeBase, KnowledgeBase, KnowledgeBaseDraft, KnowledgeFile, KnowledgeFileList, PaginationQuery, UpdateKnowledgeBase } from '../types.js';

/**
 * A document to add: a browser File (its name is used), or bytes with a file
 * name. The name's extension decides how it is read: .pdf, .docx, .txt, .md,
 * .csv or .html.
 */
export type KnowledgeDocument =
    | Blob
    | { filename: string; data: Blob | ArrayBuffer | Uint8Array; contentType?: string };

function toPart(doc: KnowledgeDocument, index: number): { blob: Blob; filename: string } {
    if (doc instanceof Blob) {
        const named = (doc as Blob & { name?: unknown }).name;
        return { blob: doc, filename: typeof named === 'string' && named ? named : `document-${index + 1}` };
    }
    const data = doc.data instanceof Blob ? doc.data : new Blob([doc.data instanceof Uint8Array ? new Uint8Array(doc.data) : doc.data]);
    return { blob: doc.contentType ? new Blob([data], { type: doc.contentType }) : data, filename: doc.filename };
}

const enc = encodeURIComponent;

/** Knowledge bases: facts and FAQs an agent can draw on. */
export class KnowledgeBases {
    constructor(private readonly http: Http) {}

    list(query: PaginationQuery = {}, opts?: RequestOptions): Promise<Page<KnowledgeBase>> {
        return this.http.list<KnowledgeBase>('/v1/knowledge-bases', query, opts);
    }

    create(body: CreateKnowledgeBase, opts?: RequestOptions): Promise<KnowledgeBase> {
        return this.http.request<KnowledgeBase>('POST', '/v1/knowledge-bases', { ...opts, body });
    }

    /** Reads a website and returns a draft. Nothing is saved: review it, then pass it to `create`. */
    importFromWebsite(url: string, opts?: RequestOptions): Promise<KnowledgeBaseDraft> {
        return this.http.request<KnowledgeBaseDraft>('POST', '/v1/knowledge-bases/import', { ...opts, body: { url } });
    }

    /** Read one document into a draft of the three fields. Nothing is saved. */
    importFile(file: KnowledgeDocument, opts?: RequestOptions): Promise<KnowledgeBaseDraft> {
        const form = new FormData();
        const { blob, filename } = toPart(file, 0);
        form.append('file', blob, filename);
        return this.http.request<KnowledgeBaseDraft>('POST', '/v1/knowledge-bases/import-file', { ...opts, body: form });
    }

    /** The knowledge base's documents, with their status. */
    listFiles(id: string, opts?: RequestOptions): Promise<KnowledgeFileList> {
        return this.http.request<KnowledgeFileList>('GET', `/v1/knowledge-bases/${enc(id)}/files`, opts);
    }

    /**
     * Add documents (up to 5 per call), or one from a public URL. Each comes
     * back `processing`; poll retrieveFile until it is `ready`. Agents using the
     * knowledge base then search it during calls.
     */
    addFiles(id: string, files: KnowledgeDocument[] | AddKnowledgeFile, opts?: RequestOptions): Promise<KnowledgeFileList> {
        let body: FormData | AddKnowledgeFile;
        if (Array.isArray(files)) {
            const form = new FormData();
            files.forEach((f, i) => { const { blob, filename } = toPart(f, i); form.append('files', blob, filename); });
            body = form;
        } else {
            body = files;
        }
        return this.http.request<KnowledgeFileList>('POST', `/v1/knowledge-bases/${enc(id)}/files`, { ...opts, body });
    }

    retrieveFile(id: string, fileId: string, opts?: RequestOptions): Promise<KnowledgeFile> {
        return this.http.request<KnowledgeFile>('GET', `/v1/knowledge-bases/${enc(id)}/files/${enc(fileId)}`, opts);
    }

    /** Removes the file and what agents could find in it. */
    deleteFile(id: string, fileId: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/knowledge-bases/${enc(id)}/files/${enc(fileId)}`, opts);
    }

    retrieve(id: string, opts?: RequestOptions): Promise<KnowledgeBase> {
        return this.http.request<KnowledgeBase>('GET', `/v1/knowledge-bases/${enc(id)}`, opts);
    }

    /** Only the fields sent are changed. */
    update(id: string, body: UpdateKnowledgeBase, opts?: RequestOptions): Promise<KnowledgeBase> {
        return this.http.request<KnowledgeBase>('PATCH', `/v1/knowledge-bases/${enc(id)}`, { ...opts, body });
    }

    delete(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/knowledge-bases/${enc(id)}`, opts);
    }
}
