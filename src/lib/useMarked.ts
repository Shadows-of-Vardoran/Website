import { marked } from 'marked';
import markedAlert from 'marked-alert';
import imageTlCorner from './assets/image_tl_corner.png';
import imageBrCorner from './assets/image_br_corner.png';

// Maps lowercased wiki link targets to hrefs. Keys are entry names, aliases,
// and 'collection/slug' paths. The Codex builds it with buildWikiRegistry.
export type WikiLinkMap = Map<string, string>;

export interface ParseOptions {
  // Turns [[Name]] and [[Name|Display Text]] into links. Omit it and the
  // markdown is parsed as is, with no wiki link pass.
  wikiLinks?: WikiLinkMap;
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const WIKI_LINK_PATTERN = /\[\[([^[\]|\n]+?)(?:\|([^[\]\n]+?))?\]\]/g;

// Stub links point at the Codex search. The Codex page opens the search modal
// on a click, and on load when the URL has ?q= and no ?page=.
const wikiStubHref = (name: string) => `/codex?q=${encodeURIComponent(name)}`;

const replaceWikiLinks = (text: string, wikiLinks: WikiLinkMap) =>
  text.replace(WIKI_LINK_PATTERN, (_match, rawTarget: string, rawDisplay: string | undefined) => {
    const target = rawTarget.trim();
    const display = escapeHtml((rawDisplay ?? rawTarget).trim());
    const href = wikiLinks.get(target.toLowerCase());
    if (href) return `<a href="${escapeHtml(href)}" class="wiki-link">${display}</a>`;
    return `<a href="${escapeHtml(wikiStubHref(target))}" class="wiki-stub" data-wiki-stub="${escapeHtml(target)}" title="Not written yet">${display}</a>`;
  });

// Replaces wiki links outside of fenced code blocks and inline code spans.
const preprocessWikiLinks = (markdown: string, wikiLinks: WikiLinkMap) => {
  if (!markdown.includes('[[')) return markdown;
  const parts = markdown.split(/(^(?:```|~~~)[^\n]*\n[\s\S]*?^(?:```|~~~)[ \t]*$)/m);
  return parts
    .map((part, i) => {
      // Odd indexes are the fenced code blocks captured by the split.
      if (i % 2 === 1) return part;
      return part
        .split(/(`+[^`\n]*?`+)/)
        .map((chunk, j) => (j % 2 === 1 ? chunk : replaceWikiLinks(chunk, wikiLinks)))
        .join('');
    })
    .join('');
};

export const useMarked = () => {
  const slugify = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^\w]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const parse = (markdown: string, options?: ParseOptions): Promise<string> | string => {
    if (options?.wikiLinks) markdown = preprocessWikiLinks(markdown, options.wikiLinks);

    marked.use(
      markedAlert({
        variants: [
          {
            type: 'funfact',
            icon: '<i class="mdi mdi-lightbulb-on-outline" aria-hidden="true"></i>',
            title: 'Fun Fact',
          },
          {
            type: 'hotspot',
            icon: '<i class="mdi mdi-fire" aria-hidden="true"></i>',
            title: 'Hotspot',
          },
          {
            type: 'example',
            icon: '<svg class="octicon octicon-book mr-2" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.318.51 3.072 1.332A4.743 4.743 0 0 1 11.003 1h4.253a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-4.253a3.243 3.243 0 0 0-2.618 1.332.75.75 0 0 1-1.264 0A3.243 3.243 0 0 0 4.753 15H.75a.75.75 0 0 1-.75-.75Zm7.251 10.324c.417-.508.976-1.017 1.76-1.324a.75.75 0 0 1 .49 0c.783.307 1.342.816 1.76 1.324a.75.75 0 0 1-1.188.912c-.212-.258-.482-.508-.813-.672a3.016 3.016 0 0 0-.808.672.75.75 0 1 1-1.188-.912ZM8 2.586A3.242 3.242 0 0 0 5.003 2H1.5v11h3.503c1.227 0 2.318.51 3.072 1.332a.75.75 0 0 0 .22.175V2.586ZM11.003 2a3.242 3.242 0 0 0-2.998.586v10.92a.75.75 0 0 0 .22-.175A4.743 4.743 0 0 1 11.003 12H14.5V2h-3.497Z"></path></svg>',
            title: 'Example',
          },
        ],
      })
    );

    const renderer = new marked.Renderer();

    renderer.heading = ({ tokens, depth }) => {
      // tokens is an array of inline tokens; join their raw text
      const safeText = tokens
        .map((t) => t.raw || '')
        .join('')
        .replace(/\*\*|\*/g, '')
        .trim();
      const id = slugify(safeText);
      return `<h${depth} id="${id}">${safeText}</h${depth}>`;
    };

    let depth = 0;
    let isOrdered = false;

    renderer.list = function (token) {
      depth++;
      isOrdered = token.ordered;
      const tag = token.ordered ? 'ol' : 'ul';
      const cls = token.ordered ? 'class="marked-ol"' : '';
      const items = token.items.map((item) => renderer.listitem(item)).join('');
      const html = `<${tag} ${cls}>${items}</${tag}>`;
      depth--;
      return html;
    };

    renderer.listitem = function (token) {
      const html = Array.isArray(token.tokens) ? marked.parser(token.tokens, { renderer }) : String(token.text || '');
      if (isOrdered) {
        return `<li class="flex items-start mb-2"><span class="inline-block w-6 mr-2 shrink-0 font-bold text-tprimary-50 marked-ol-num"></span><span class="flex-grow">${html}</span></li>`;
      } else if (depth === 1) {
        const dot = `<span class="inline-block w-2 h-2 mt-[0.55em] mr-2 rounded-full shrink-0" style="background-color:var(--dot-color, var(--color-tprimary-500))"></span>`;
        return `<li class="flex items-start mb-2">${dot}<span class="flex-grow">${html}</span></li>`;
      } else {
        const dot = `<span class="inline-block w-2 h-2 mt-[0.5em] mr-2 shrink-0" style="background:none"><svg width="12" height="12" viewBox="0 0 16 16"><polygon points="8,2 14,8 8,14 2,8" fill="#A855F7"/></svg></span>`;
        return `<li class="flex items-start mb-2">${dot}<span class="flex-grow">${html}</span></li>`;
      }
    };

    renderer.html = (token) => {
      let text = token.text;

      text = text.replace(/((?:^|\n)((?:- .+\n?)+))/g, (_match, block) => {
        const listHtml = marked.parse(block.trim(), { renderer });
        return '\n' + listHtml;
      });

      if (text.includes('<img')) {
        text = text.replace(/<img\s+([^>]*?)>/g, (_match, attrs) => {
          const classMatch = attrs.match(/class="([^"]*)"/);
          const attrsClean = attrs.replace(/\s*class="[^"]*"/, '').trim();
          const wrapperClass = classMatch ? classMatch[1] : '';
          return `
        <div class="marked-image ${wrapperClass}">
          <img src="assets/image_tl_corner.png" alt="" class="tl-corner" />
          <img ${attrsClean}>
          <img src="assets/image_br_corner.png" alt="" class="br-corner" />
        </div>
      `;
        });
        return text;
      }

      return text;
    };

    renderer.table = function (token) {
      const numCols = token.header.length;

      if (numCols === 2) {
        const rendererThis = this as unknown as { parser: { parseInline(tokens: unknown[]): string } };
        const p = (t: unknown[]) => (t && t.length ? rendererThis.parser.parseInline(t) : '');

        let html = '<div class="flex flex-col">';
        let rowIndex = 0;

        token.rows.forEach((row) => {
          const cells = row.map((c) => p(c.tokens));
          const isSectionHeader = !cells[1] || !cells[1].replace(/<[^>]+>/g, '').trim();

          if (isSectionHeader) {
            html += `<div class="command-section-header mt-4 mb-2 font-cinzel font-bold text-tprimary-300 border-b border-tprimary-900/30 pb-1">${cells[0]}</div>`;
          } else {
            const parity = rowIndex % 2 === 0 ? 'command-row-even' : 'command-row-odd';
            html += `<div class="command-row ${parity} mb-3">`;
            html += `<div class="command-cmd font-mono text-warm">${cells[0]}</div>`;
            html += `<div class="command-desc ml-4 mt-0.5 text-tprimary-400">${cells[1]}</div>`;
            html += '</div>';
            rowIndex++;
          }
        });

        html += '</div>';
        return html;
      }

      const fallbackHtml = marked.Renderer.prototype.table.call(this, token);
      return `<div class="overflow-x-auto">${fallbackHtml}</div>`;
    };

    const html = marked(markdown, { renderer });

    return html;
  };

  return { parse, slugify };
};
