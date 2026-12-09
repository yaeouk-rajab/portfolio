/**
 * Pure helpers for the AI assistant widget (no framework, no innerHTML).
 *
 * Model output is untrusted text: it can come from a prompt-injected page or a
 * manipulated question. Everything here builds DOM nodes with textContent and
 * validates URLs, so a reply can never inject markup, scripts or javascript: links.
 */

export interface Source {
  n: number;
  title: string;
  url: string | null;
  kind?: string | null;
}

export interface SseEvent {
  event: string;
  data: unknown;
}

/** Only http(s) URLs are ever linked. Returns the normalised href, or null. */
export function safeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

/**
 * Incremental server-sent-events parser. Feed it text chunks as they arrive;
 * it returns the complete events and keeps the unfinished tail in `rest`.
 */
export function parseSse(buffer: string): { events: SseEvent[]; rest: string } {
  const text = buffer.replace(/\r\n/g, '\n');
  const blocks = text.split('\n\n');
  const rest = blocks.pop() ?? '';
  const events: SseEvent[] = [];
  for (const block of blocks) {
    let event = 'message';
    let data = '';
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    if (!data) continue;
    try {
      events.push({ event, data: JSON.parse(data) });
    } catch {
      /* ignore a malformed event rather than break the stream */
    }
  }
  return { events, rest };
}

export interface FriendlyError {
  message: string;
  /** Seconds to wait before another question (rate limit), if known. */
  retryAfter?: number;
}

/** Map an HTTP failure to a message a visitor can act on. */
export function httpError(status: number, retryAfterHeader: string | null, detail?: string): FriendlyError {
  if (status === 429) {
    const secs = Math.max(1, Math.min(3600, Number.parseInt(retryAfterHeader ?? '', 10) || 30));
    return { message: `Too many questions in a short time. Please wait ${secs} seconds.`, retryAfter: secs };
  }
  if (status === 503) return { message: detail || 'The assistant has reached its daily limit. Please try again tomorrow.' };
  if (status === 422) return { message: 'Please keep your question between 1 and 500 characters.' };
  return { message: 'The assistant is unavailable right now. Please try again shortly.' };
}

const CLS = {
  p: 'whitespace-pre-wrap',
  ul: 'list-disc space-y-1 pl-5',
  code: 'rounded bg-surface-2 px-1 font-mono text-[0.9em]',
  cite: 'link font-mono text-xs no-underline hover:underline',
} as const;

/** Inline markup: **bold**, `code` and [n] citations. Everything else stays plain text. */
function renderInline(parent: HTMLElement, text: string, sources: Source[]): void {
  const parts = text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\[\d+\])/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const el = document.createElement('strong');
      el.textContent = part.slice(2, -2);
      parent.append(el);
    } else if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      const el = document.createElement('code');
      el.className = CLS.code;
      el.textContent = part.slice(1, -1);
      parent.append(el);
    } else if (/^\[\d+\]$/.test(part)) {
      const n = Number.parseInt(part.slice(1, -1), 10);
      const src = sources.find((s) => s.n === n);
      const href = src ? safeHttpUrl(src.url) : null;
      if (src && href) {
        const sup = document.createElement('sup');
        const a = document.createElement('a');
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = CLS.cite;
        a.textContent = part;
        a.setAttribute('aria-label', `Source ${n}: ${src.title} (opens in a new tab)`);
        sup.append(a);
        parent.append(sup);
      } else {
        parent.append(document.createTextNode(part));
      }
    } else {
      parent.append(document.createTextNode(part));
    }
  }
}

/** Render a model answer into `container` using only safe DOM APIs. */
export function renderAnswer(container: HTMLElement, text: string, sources: Source[]): void {
  container.replaceChildren();
  let list: HTMLUListElement | null = null;
  let para: HTMLParagraphElement | null = null;
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    const bullet = /^\s*[*-]\s+(.*)$/.exec(line);
    if (bullet) {
      para = null;
      if (!list) {
        list = document.createElement('ul');
        list.className = CLS.ul;
        container.append(list);
      }
      const li = document.createElement('li');
      renderInline(li, bullet[1], sources);
      list.append(li);
    } else if (line.trim() === '') {
      list = null;
      para = null;
    } else {
      list = null;
      if (!para) {
        para = document.createElement('p');
        para.className = CLS.p;
        container.append(para);
      } else {
        para.append(document.createTextNode('\n'));
      }
      renderInline(para, line, sources);
    }
  }
}
