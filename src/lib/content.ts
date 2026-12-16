import raw from '../content/site.md?raw';

export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'steps'; items: string[] }
  | { type: 'faq'; items: { q: string; a: string }[] }
  | { type: 'buttons'; labels: string[] }
  | { type: 'configurator' }
  | { type: 'form' };

export type Section = {
  title: string;
  anchor: string;
  blocks: Block[];
};

export type FlowChunk = { kind: 'flow'; blocks: Block[] };
export type Chunk = FlowChunk | { kind: 'configurator' };

const RU: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

export function slugify(input: string): string {
  let out = '';
  for (const ch of input.toLowerCase().trim()) {
    if (RU[ch]) out += RU[ch];
    else if (/[a-z0-9]/.test(ch)) out += ch;
    else out += '-';
  }
  return out.replace(/-+/g, '-').replace(/^-|-$/g, '') || 'section';
}

function stripFrontmatter(md: string): string {
  if (!md.startsWith('---')) return md;
  const end = md.indexOf('\n---', 3);
  if (end === -1) return md;
  return md.slice(end + 4);
}

function parseBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  let steps: string[] | null = null;
  let faq: { q: string; a: string }[] | null = null;

  const flushSteps = () => {
    if (steps && steps.length) blocks.push({ type: 'steps', items: steps });
    steps = null;
  };
  const flushFaq = () => {
    if (faq && faq.length) blocks.push({ type: 'faq', items: faq });
    faq = null;
  };

  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('<!--')) {
      flushSteps();
      flushFaq();
      continue;
    }

    if (line === '[Конфигуратор]') {
      flushSteps();
      flushFaq();
      blocks.push({ type: 'configurator' });
      continue;
    }

    const buttons = line.match(/^Кнопк[аи]:\s*(.+)$/i);
    if (buttons) {
      flushSteps();
      flushFaq();
      const labels = [...buttons[1].matchAll(/«([^»]+)»/g)].map((m) => m[1].trim());
      if (labels.length) blocks.push({ type: 'buttons', labels });
      continue;
    }

    if (/^Поля:\s*/i.test(line)) {
      flushSteps();
      flushFaq();
      blocks.push({ type: 'form' });
      continue;
    }

    const step = line.match(/^\d+\.\s+(.+)$/);
    if (step) {
      flushFaq();
      steps ??= [];
      steps.push(step[1].trim());
      continue;
    }

    const qa = line.match(/^(.+?\?)\s+(\S.+)$/);
    if (qa) {
      flushSteps();
      faq ??= [];
      faq.push({ q: qa[1].trim(), a: qa[2].trim() });
      continue;
    }

    flushSteps();
    flushFaq();
    blocks.push({ type: 'paragraph', text: line });
  }

  flushSteps();
  flushFaq();
  return blocks;
}

export function parseSite(md: string): Section[] {
  const text = stripFrontmatter(md.replace(/^\uFEFF/, ''));
  const sections: { title: string; body: string[] }[] = [];
  let current: { title: string; body: string[] } | null = null;

  for (const line of text.split(/\r?\n/)) {
    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      current = { title: heading[1].replace(/^\d+\.\s+/, ''), body: [] };
      sections.push(current);
      continue;
    }
    if (/^#\s+/.test(line)) continue;
    if (current) current.body.push(line);
  }

  const used = new Set<string>();
  const unique = (base: string) => {
    let id = base;
    let n = 2;
    while (used.has(id)) id = `${base}-${n++}`;
    used.add(id);
    return id;
  };

  return sections.map((section) => {
    const blocks = parseBlocks(section.body.join('\n'));
    const hasForm = blocks.some((block) => block.type === 'form');
    return {
      title: section.title,
      anchor: unique(hasForm ? 'zayavka' : slugify(section.title)),
      blocks,
    };
  });
}

export function splitBlocks(blocks: Block[]): Chunk[] {
  const chunks: Chunk[] = [];
  let flow: Block[] = [];
  const flush = () => {
    if (!flow.length) return;
    chunks.push({ kind: 'flow', blocks: flow });
    flow = [];
  };
  for (const block of blocks) {
    if (block.type === 'configurator') {
      flush();
      chunks.push({ kind: 'configurator' });
    } else {
      flow.push(block);
    }
  }
  flush();
  return chunks;
}

export const sections: Section[] = parseSite(raw);
