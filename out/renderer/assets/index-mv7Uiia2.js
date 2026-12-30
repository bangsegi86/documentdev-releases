const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./exportDocx--GFGqCjk.js","./vendor-D5yc0boW.js","./editor-BLv4IgBs.js","./highlight-BY_I_B51.js","./highlight-nRhTx7Gt.css"])))=>i.map(i=>d[i]);
import { r as reactExports, j as jsxRuntimeExports, c as create, d as ReactDOM } from "./vendor-D5yc0boW.js";
import { a as PluginKey, H as Heading, P as Plugin, E as Extension, T as TextSelection, b as DecorationSet, D as Decoration, i as isInTable, S as Slice, c as TableCell, d as TableHeader, N as NodeViewWrapper, I as Image$1, R as ReactNodeViewRenderer, m as mergeAttributes, e as TableRow, g as TextStyle, h as StarterKit, j as Table, L as Link, k as Placeholder, l as TableMap, n as closeHistory, u as useEditorState, o as getSchema, p as generateHTML, q as EditorState, r as CellSelection, s as useEditor, t as EditorContent } from "./editor-BLv4IgBs.js";
import { C as CodeBlockLowlight, m as markdown, y as yaml, c as csharp, j as java, s as sql, a as css, x as xml, p as python, b as shell, d as bash, e as json, t as typescript, f as javascript, g as createLowlight, H as HighlightJS, h as githubTheme } from "./highlight-BY_I_B51.js";
const cache = /* @__PURE__ */ new Map();
function slugify(text2) {
  const hit = cache.get(text2);
  if (hit !== void 0) return hit;
  if (cache.size > 2e3) cache.clear();
  const base = text2.trim().toLowerCase().replace(/[\s]+/g, "-").replace(/[^\p{L}\p{N}\-_]/gu, "").replace(/-+/g, "-").replace(/^-|-$/g, "");
  const slug = base || "section";
  cache.set(text2, slug);
  return slug;
}
function editTouches(before, after, typeName) {
  if (before === after) return false;
  let start = 0;
  let endA = before.childCount;
  let endB = after.childCount;
  while (start < endA && start < endB && before.child(start) === after.child(start)) start++;
  while (endA > start && endB > start && before.child(endA - 1) === after.child(endB - 1)) {
    endA--;
    endB--;
  }
  const has = (doc, end) => {
    for (let i = start; i < end; i++) {
      const block = doc.child(i);
      if (block.type.name === typeName) return true;
      let found = false;
      block.descendants((n) => {
        if (n.type.name === typeName) found = true;
        return !found && !n.isTextblock;
      });
      if (found) return true;
    }
    return false;
  };
  return has(before, endA) || has(after, endB);
}
const idPluginKey = new PluginKey("headingId");
const REFRESH_HEADING_IDS = "docdevRefreshHeadingIds";
const HeadingWithId = Heading.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute("id"),
        renderHTML: (attributes) => attributes.id ? { id: attributes.id } : {}
      }
    };
  },
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      ...this.parent?.() ?? [],
      new Plugin({
        key: idPluginKey,
        props: {
          handleDOMEvents: {
            // Ids are left alone during IME composition (see below); catch up
            // once the text is final, so a heading typed in Korean has its id
            // even if the document is saved right away.
            compositionend: (view) => {
              setTimeout(() => {
                if (!view.isDestroyed && !view.composing) {
                  view.dispatch(view.state.tr.setMeta(REFRESH_HEADING_IDS, true).setMeta("addToHistory", false));
                }
              }, 50);
              return false;
            }
          }
        },
        appendTransaction: (transactions, oldState, newState) => {
          const forced = transactions.some((tr2) => tr2.getMeta(REFRESH_HEADING_IDS));
          if (!forced && !editTouches(oldState.doc, newState.doc, "heading")) return null;
          if (editor?.view?.composing) return null;
          const seen2 = /* @__PURE__ */ new Map();
          const updates = [];
          newState.doc.descendants((node, pos) => {
            if (node.type.name !== "heading") {
              return !node.isTextblock;
            }
            const base = slugify(node.textContent);
            const count = seen2.get(base) ?? 0;
            seen2.set(base, count + 1);
            const id = count === 0 ? base : `${base}-${count + 1}`;
            if (node.attrs.id !== id) updates.push({ pos, node, id });
          });
          if (updates.length === 0) return null;
          const tr = newState.tr;
          for (const { pos, node, id } of updates) {
            tr.setNodeMarkup(pos, void 0, { ...node.attrs, id });
          }
          tr.setMeta("addToHistory", false);
          return tr;
        }
      })
    ];
  }
});
const searchPluginKey = new PluginKey("searchReplace");
function lowerSameLength(text2) {
  const lower = text2.toLowerCase();
  if (lower.length === text2.length) return lower;
  let out = "";
  for (let i = 0; i < text2.length; i++) {
    const l = text2[i].toLowerCase();
    out += l.length === 1 ? l : text2[i];
  }
  return out;
}
function gatherMatches(doc, term, caseSensitive) {
  const matches = [];
  if (!term) return matches;
  const needle = caseSensitive ? term : lowerSameLength(term);
  doc.descendants((block, blockPos) => {
    if (!block.isTextblock) return true;
    let text2 = "";
    const posAt = [];
    block.forEach((child, offset) => {
      const start = blockPos + 1 + offset;
      if (child.isText && child.text) {
        text2 += child.text;
        for (let i = 0; i < child.text.length; i++) posAt.push(start + i);
      } else {
        text2 += "￿";
        posAt.push(start);
      }
    });
    const haystack = caseSensitive ? text2 : lowerSameLength(text2);
    let idx = haystack.indexOf(needle);
    while (idx !== -1) {
      matches.push({ from: posAt[idx], to: posAt[idx + needle.length - 1] + 1 });
      idx = haystack.indexOf(needle, idx + needle.length);
    }
    return false;
  });
  return matches;
}
function buildDeco(doc, matches, current) {
  const decos = matches.map(
    (m, i) => Decoration.inline(m.from, m.to, {
      class: i === current ? "search-match search-match-current" : "search-match"
    })
  );
  return DecorationSet.create(doc, decos);
}
function getSearchState(state) {
  return searchPluginKey.getState(state);
}
const SearchReplace = Extension.create({
  name: "searchReplace",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: searchPluginKey,
        state: {
          init: () => ({
            term: "",
            caseSensitive: false,
            matches: [],
            current: 0,
            deco: DecorationSet.empty
          }),
          apply(tr, value, _oldState, newState) {
            const meta = tr.getMeta(searchPluginKey);
            if (!meta && !tr.docChanged) return value;
            const term = meta && "term" in meta ? meta.term : value.term;
            const caseSensitive = meta && "caseSensitive" in meta ? meta.caseSensitive : value.caseSensitive;
            const matches = gatherMatches(newState.doc, term, caseSensitive);
            let current = meta && "current" in meta ? meta.current : value.current;
            if (current >= matches.length) current = matches.length > 0 ? matches.length - 1 : 0;
            if (current < 0) current = 0;
            return { term, caseSensitive, matches, current, deco: buildDeco(newState.doc, matches, current) };
          }
        },
        props: {
          decorations(state) {
            return searchPluginKey.getState(state).deco;
          }
        }
      })
    ];
  },
  addCommands() {
    return {
      setSearchTerm: (term) => ({ state, dispatch }) => {
        dispatch?.(state.tr.setMeta(searchPluginKey, { term, current: 0 }));
        return true;
      },
      setSearchCaseSensitive: (value) => ({ state, dispatch }) => {
        dispatch?.(state.tr.setMeta(searchPluginKey, { caseSensitive: value, current: 0 }));
        return true;
      },
      findNext: () => ({ state, dispatch }) => {
        const s = getSearchState(state);
        if (!s.matches.length) return false;
        const next = (s.current + 1) % s.matches.length;
        const m = s.matches[next];
        const tr = state.tr.setMeta(searchPluginKey, { current: next });
        tr.setSelection(TextSelection.create(tr.doc, m.from, m.to)).scrollIntoView();
        dispatch?.(tr);
        return true;
      },
      findPrevious: () => ({ state, dispatch }) => {
        const s = getSearchState(state);
        if (!s.matches.length) return false;
        const prev = (s.current - 1 + s.matches.length) % s.matches.length;
        const m = s.matches[prev];
        const tr = state.tr.setMeta(searchPluginKey, { current: prev });
        tr.setSelection(TextSelection.create(tr.doc, m.from, m.to)).scrollIntoView();
        dispatch?.(tr);
        return true;
      },
      replaceCurrent: (text2) => ({ state, dispatch }) => {
        const s = getSearchState(state);
        const m = s.matches[s.current];
        if (!m) return false;
        dispatch?.(state.tr.insertText(text2, m.from, m.to));
        return true;
      },
      replaceAll: (text2) => ({ state, dispatch }) => {
        const s = getSearchState(state);
        if (!s.matches.length) return false;
        const tr = state.tr;
        for (let i = s.matches.length - 1; i >= 0; i--) {
          const m = s.matches[i];
          tr.insertText(text2, m.from, m.to);
        }
        dispatch?.(tr);
        return true;
      },
      clearSearch: () => ({ state, dispatch }) => {
        dispatch?.(state.tr.setMeta(searchPluginKey, { term: "", current: 0 }));
        return true;
      }
    };
  }
});
function isOfficeHtml(html) {
  return /urn:schemas-microsoft-com:office|mso-|class="?Mso/i.test(html);
}
function rtfImages(rtf) {
  const out = [];
  for (let at = rtf.indexOf("\\pict"); at >= 0; at = rtf.indexOf("\\pict", at + 5)) {
    if (!/[\\{\s]/.test(rtf[at + 5] ?? "")) continue;
    let own = "";
    let depth = 0;
    let i = at;
    for (let from = at; i < rtf.length; i++) {
      const c = rtf[i];
      if (c === "{") {
        if (depth++ === 0) own += rtf.slice(from, i) + " ";
      } else if (c === "}") {
        if (depth === 0) {
          own += rtf.slice(from, i);
          break;
        }
        if (--depth === 0) from = i + 1;
      }
    }
    const kind = /\\(png|jpeg)blip/.exec(own);
    const hex = (/(?:^|[\s])([0-9a-fA-F\s]+)$/.exec(own.slice(own.lastIndexOf("\\")))?.[1] ?? "").replace(/\s+/g, "");
    if (!kind || hex.length < 100) continue;
    let bin = "";
    for (let k = 0; k + 1 < hex.length; k += 2) bin += String.fromCharCode(parseInt(hex.slice(k, k + 2), 16));
    out.push(`data:image/${kind[1]};base64,${btoa(bin)}`);
  }
  return out;
}
const listLevel = (el) => {
  const m = /mso-list:\s*l\d+\s+level(\d+)/i.exec(el.getAttribute("style") ?? "");
  return m ? Number(m[1]) : 0;
};
function takeMarker(p2) {
  const ignore = p2.querySelector('span[style*="mso-list:Ignore" i], span[style*="mso-list: Ignore" i]');
  if (ignore) {
    const text2 = ignore.textContent ?? "";
    let el = ignore;
    while (el.parentElement && el.parentElement !== p2 && el.parentElement.textContent === text2) el = el.parentElement;
    el.remove();
    return text2.trim();
  }
  const walker = p2.ownerDocument.createTreeWalker(p2, NodeFilter.SHOW_COMMENT);
  while (walker.nextNode()) {
    const open = walker.currentNode;
    if (!/if !supportLists/i.test(open.data)) continue;
    let text2 = "";
    for (let n = open.nextSibling; n && !(n.nodeType === 8 && /endif/i.test(n.data)); ) {
      const next = n.nextSibling;
      text2 += n.textContent ?? "";
      n.remove();
      n = next;
    }
    return text2.trim();
  }
  return "";
}
function buildLists(doc) {
  const items = Array.from(doc.querySelectorAll("p, div")).filter((p2) => listLevel(p2) > 0 && !p2.querySelector("p, table"));
  const done = /* @__PURE__ */ new Set();
  for (const first of items) {
    if (done.has(first)) continue;
    const run = [first];
    for (let n = first.nextElementSibling; n && items.includes(n); n = n.nextElementSibling) run.push(n);
    run.forEach((p2) => done.add(p2));
    const anchor = doc.createComment("");
    first.before(anchor);
    const open = [];
    const roots = [];
    for (const p2 of run) {
      const level = listLevel(p2);
      const marker = takeMarker(p2);
      const tag = /^[([]?(\d+|[a-zA-Z가-하]|[ivxIVX]+)[.)\]]/.test(marker) || /^[①-⑳]/.test(marker) ? "ol" : "ul";
      while (open.length && (open[open.length - 1].level > level || open[open.length - 1].level === level && open[open.length - 1].tag !== tag)) open.pop();
      let top = open[open.length - 1];
      if (!top || top.level < level) {
        const el = doc.createElement(tag);
        const parentItem = top?.el.lastElementChild;
        if (parentItem) parentItem.appendChild(el);
        else roots.push(el);
        top = { level, tag, el };
        open.push(top);
      }
      const li = doc.createElement("li");
      const body = doc.createElement("p");
      body.append(...Array.from(p2.childNodes));
      li.appendChild(body);
      top.el.appendChild(li);
      p2.remove();
    }
    anchor.replaceWith(...roots);
  }
}
function cleanOfficeHtml(html, rtf) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  buildLists(doc);
  const local = Array.from(doc.querySelectorAll("img")).filter((i) => !/^(data:|https?:)/i.test(i.getAttribute("src") ?? ""));
  const pictures = local.length ? rtfImages(rtf) : [];
  const matched = pictures.length === local.length;
  local.forEach((img, i) => matched ? img.setAttribute("src", pictures[i]) : img.remove());
  doc.querySelectorAll('[style*="color" i]').forEach((el) => {
    if (/^(black|windowtext|rgb\(0, 0, 0\)|#000(000)?)$/i.test(el.style.color)) el.style.removeProperty("color");
  });
  return { html: doc.documentElement.outerHTML, lostImages: matched ? 0 : local.length };
}
function parseTsv(text2) {
  const rows = [[]];
  const re = /(?:^|(?<=[\t\n]))"((?:[^"]|"")*)"(?=\t|\n|$)|([^\t\n]*)/y;
  const src = text2.replace(/\r\n?/g, "\n").replace(/\n+$/, "");
  let i = 0;
  for (; ; ) {
    re.lastIndex = i;
    const m = re.exec(src);
    rows[rows.length - 1].push(m[1] !== void 0 ? m[1].replace(/""/g, '"') : m[2]);
    i = re.lastIndex;
    if (i >= src.length) return rows;
    if (src[i] === "\n") rows.push([]);
    i++;
  }
}
function asTable(text2, inTable) {
  if (!text2.includes("	")) return null;
  const rows = parseTsv(text2);
  const cols = rows[0].length;
  if (cols < 2 || rows.some((r) => r.length !== cols)) return null;
  if (rows.length < 2 && !inTable) return null;
  if (rows.every((r) => r[0].trim() === "")) return null;
  return rows;
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
const SmartPaste = Extension.create({
  name: "smartPaste",
  priority: 1e3,
  // before the table and image paste handlers
  addOptions() {
    return { onImagesLost: () => {
    } };
  },
  addProseMirrorPlugins() {
    const { onImagesLost } = this.options;
    let rtf = "";
    let nested = false;
    const rawPaste = (view) => view.input.shiftKey;
    return [
      new Plugin({
        props: {
          handleDOMEvents: {
            paste: (_view, event) => {
              rtf = event.clipboardData?.getData("text/rtf") ?? "";
              return false;
            }
          },
          transformPastedHTML: (html) => {
            if (!isOfficeHtml(html)) return html;
            const res = cleanOfficeHtml(html, rtf);
            if (res.lostImages) setTimeout(() => onImagesLost(res.lostImages));
            return res.html;
          },
          transformPasted: (slice, view) => {
            const table2 = slice.content.childCount === 1 ? slice.content.firstChild : null;
            if (table2?.type.name !== "table" || isInTable(view.state)) return slice;
            if (table2.childCount !== 1 || table2.firstChild.childCount !== 1) return slice;
            const cell = table2.firstChild.firstChild;
            return cell.firstChild?.isTextblock && cell.lastChild?.isTextblock ? new Slice(cell.content, 1, 1) : slice;
          },
          handlePaste: (view, event) => {
            if (nested || rawPaste(view)) return false;
            const data = event.clipboardData;
            if (!data || data.getData("text/html")) return false;
            if (view.state.selection.$from.parent.type.spec.code) return false;
            const rows = asTable(data.getData("text/plain"), isInTable(view.state));
            if (!rows) return false;
            const html = `<table>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
            nested = true;
            try {
              return view.pasteHTML(html, event);
            } finally {
              nested = false;
            }
          }
        }
      })
    ];
  }
});
const FastCodeBlock = CodeBlockLowlight.extend({
  addProseMirrorPlugins() {
    return (this.parent?.() ?? []).map((plugin) => {
      const spec = plugin.spec;
      const state = spec.state;
      if (!state) return plugin;
      return new Plugin({
        ...spec,
        // `props` of the original read the state through the original plugin.
        props: {
          ...spec.props,
          decorations(s) {
            return this.getState(s);
          }
        },
        state: {
          ...state,
          apply(tr, value, before, after) {
            if (!tr.docChanged) return value;
            if (!editTouches(before.doc, after.doc, "codeBlock")) return value.map(tr.mapping, tr.doc);
            return state.apply.call(this, tr, value, before, after);
          }
        }
      });
    });
  }
});
const backgroundColor = {
  backgroundColor: {
    default: null,
    parseHTML: (el) => el.style.backgroundColor || el.getAttribute("data-background-color") || null,
    renderHTML: (attrs) => attrs.backgroundColor ? {
      style: `background-color: ${attrs.backgroundColor}`,
      "data-background-color": attrs.backgroundColor
    } : {}
  }
};
const TableCellBg = TableCell.extend({
  addAttributes() {
    return { ...this.parent?.(), ...backgroundColor };
  }
});
const TableHeaderBg = TableHeader.extend({
  addAttributes() {
    return { ...this.parent?.(), ...backgroundColor };
  }
});
const TextColor = Extension.create({
  name: "textColor",
  addOptions() {
    return { types: ["textStyle"] };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          color: {
            default: null,
            parseHTML: (el) => el.getAttribute("data-color") || el.style.color || null,
            renderHTML: (attrs) => attrs.color ? { style: `color: ${attrs.color}`, "data-color": attrs.color } : {}
          }
        }
      }
    ];
  },
  addCommands() {
    return {
      setColor: (color) => ({ chain }) => chain().setMark("textStyle", { color }).run(),
      unsetColor: () => ({ chain }) => chain().setMark("textStyle", { color: null }).removeEmptyTextStyle().run()
    };
  }
});
const HANDLES = ["nw", "ne", "sw", "se"];
function ImageNodeView({ node, updateAttributes, selected }) {
  const { src, alt, width, align: align2, caption } = node.attrs;
  const wrapperRef = reactExports.useRef(null);
  const boxRef = reactExports.useRef(null);
  const imgRef = reactExports.useRef(null);
  const liveWidth = reactExports.useRef(null);
  const boxStyle = {
    width: width ? `${width}px` : void 0,
    marginLeft: align2 === "center" || align2 === "right" ? "auto" : 0,
    marginRight: align2 === "center" || align2 === "left" ? "auto" : 0
  };
  const startResize = (e, dir) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startWidth = imgRef.current?.clientWidth ?? 0;
    const maxW = wrapperRef.current?.clientWidth ?? 2e3;
    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      let w = dir === "ne" || dir === "se" ? startWidth + dx : startWidth - dx;
      w = Math.max(40, Math.min(w, maxW));
      liveWidth.current = Math.round(w);
      if (boxRef.current) boxRef.current.style.width = `${w}px`;
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (liveWidth.current) updateAttributes({ width: liveWidth.current });
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(NodeViewWrapper, { ref: wrapperRef, className: "doc-image-nv", "data-align": align2 ?? void 0, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { ref: boxRef, className: `doc-image-box ${selected ? "selected" : ""}`, style: boxStyle, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("img", { ref: imgRef, src, alt: alt ?? "", decoding: "async", draggable: false }),
    selected && HANDLES.map((dir) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "span",
      {
        className: `doc-image-handle handle-${dir}`,
        onMouseDown: (e) => startResize(e, dir)
      },
      dir
    )),
    caption ? /* @__PURE__ */ jsxRuntimeExports.jsx("figcaption", { className: "doc-figcaption", children: caption }) : null
  ] }) });
}
const MAX_IMAGE_WIDTH = 1920;
const MAX_LOGO_WIDTH = 256;
async function downscaleDataUri(src, maxWidth = MAX_IMAGE_WIDTH) {
  const m = /^data:(image\/(?:png|jpeg|webp));base64,/i.exec(src);
  if (!m) return src;
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    if (img.naturalWidth <= maxWidth) return src;
    const width = maxWidth;
    const height = Math.max(1, Math.round(img.naturalHeight * maxWidth / img.naturalWidth));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return src;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);
    const out = canvas.toDataURL(m[1].toLowerCase(), 0.9);
    return out.length < src.length ? out : src;
  } catch {
    return src;
  }
}
function imageFiles(data) {
  return Array.from(data?.files ?? []).filter((f) => f.type.startsWith("image/"));
}
function insertImageFiles(view, files, pos) {
  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const src = await downscaleDataUri(reader.result);
      const node = view.state.schema.nodes.image.create({ src });
      const { tr } = view.state;
      if (pos === void 0) tr.replaceSelectionWith(node);
      else {
        const at = Math.min(pos, tr.doc.content.size);
        tr.replaceRangeWith(at, at, node);
      }
      view.dispatch(tr);
    };
    reader.readAsDataURL(file);
  });
}
const ResizableImage = Image$1.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el) => {
          const attr = el.getAttribute("width");
          if (attr) return parseInt(attr, 10);
          const styleW = parseInt(el.style.width || "", 10);
          return Number.isNaN(styleW) ? null : styleW;
        },
        renderHTML: (attrs) => attrs.width ? { width: attrs.width } : {}
      },
      align: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-align"),
        renderHTML: (attrs) => attrs.align ? { "data-align": attrs.align } : {}
      },
      // Visible caption text shown under the image (distinct from `alt`).
      caption: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-caption") ?? "",
        renderHTML: (attrs) => attrs.caption ? { "data-caption": attrs.caption } : {}
      }
    };
  },
  // With a caption, wrap the image in <figure> + <figcaption>; otherwise emit a
  // bare <img> (unchanged). Alignment moves onto the figure so the caption
  // tracks the image width. The editor preview is handled by the NodeView.
  renderHTML({ node, HTMLAttributes }) {
    const imgAttrs = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes);
    const caption = node.attrs.caption || "";
    if (!caption) return ["img", imgAttrs];
    const align2 = node.attrs.align;
    delete imgAttrs["data-align"];
    const figAttrs = { class: "doc-figure" };
    if (align2) figAttrs["data-align"] = align2;
    return ["figure", figAttrs, ["img", imgAttrs], ["figcaption", { class: "doc-figcaption" }, caption]];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView);
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          handlePaste: (view, event) => {
            const data = event.clipboardData;
            if (data?.getData("text/plain").trim()) return false;
            const files = imageFiles(data);
            if (files.length === 0) return false;
            event.preventDefault();
            insertImageFiles(view, files);
            return true;
          },
          // Image files dragged in from the desktop are embedded at the drop
          // point (other drops — text, moving nodes — keep the default).
          handleDrop: (view, event, _slice, moved) => {
            if (moved) return false;
            const files = imageFiles(event.dataTransfer);
            if (files.length === 0) return false;
            event.preventDefault();
            const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
            insertImageFiles(view, files, at?.pos);
            return true;
          }
        }
      })
    ];
  }
});
const LANGUAGES = {
  javascript,
  typescript,
  json,
  bash,
  shell,
  python,
  xml,
  css,
  sql,
  java,
  csharp,
  yaml,
  markdown
};
const CODE_LANGUAGES = [
  { value: "plaintext", label: "Plain Text" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "json", label: "JSON" },
  { value: "bash", label: "Bash" },
  { value: "python", label: "Python" },
  { value: "xml", label: "HTML / XML" },
  { value: "css", label: "CSS" },
  { value: "sql", label: "SQL" },
  { value: "java", label: "Java" },
  { value: "csharp", label: "C#" },
  { value: "yaml", label: "YAML" },
  { value: "markdown", label: "Markdown" }
];
const lowlight = createLowlight(LANGUAGES);
function buildExtensions(options = {}) {
  const extensions = [
    StarterKit.configure({
      heading: false,
      // replaced by HeadingWithId below
      codeBlock: false
      // replaced by FastCodeBlock below
    }),
    HeadingWithId.configure({ levels: [1, 2, 3] }),
    FastCodeBlock.configure({ lowlight }),
    // cellMinWidth: in a narrow window a many-column table scrolls sideways
    // instead of squeezing every column to a letter wide (the default is 25px;
    // 64 stays under the 68px fixed number column). Editor only — the export
    // drops these inline widths.
    Table.configure({ resizable: true, cellMinWidth: 64 }),
    TableRow,
    TableHeaderBg,
    TableCellBg,
    ResizableImage.configure({ inline: false, allowBase64: true }),
    Link.configure({ openOnClick: false, autolink: true }),
    TextStyle,
    TextColor
  ];
  if (!options.forExport) {
    extensions.push(
      Placeholder.configure({
        placeholder: options.placeholder ?? ""
      }),
      SearchReplace,
      SmartPaste.configure({ onImagesLost: options.onImagesLost ?? (() => {
      }) })
    );
  }
  return extensions;
}
const ko = {
  // toolbar
  bold: "굵게",
  italic: "기울임",
  strike: "취소선",
  inlineCode: "인라인 코드",
  h1: "주제 (H1)",
  h2: "부제 (H2)",
  h3: "소제 (H3)",
  h1Short: "주제",
  h2Short: "부제",
  h3Short: "소제",
  paragraph: "본문",
  bulletList: "글머리 목록",
  orderedList: "번호 목록",
  blockquote: "인용",
  codeBlock: "코드 블록",
  table: "표 삽입",
  image: "이미지",
  link: "링크",
  unlink: "링크 해제",
  horizontalRule: "구분선",
  undo: "실행 취소",
  redo: "다시 실행",
  // table controls
  addRowBefore: "위에 행 추가",
  addRowAfter: "아래에 행 추가",
  addColBefore: "왼쪽에 열 추가",
  addColAfter: "오른쪽에 열 추가",
  deleteRow: "행 삭제",
  deleteCol: "열 삭제",
  toggleHeaderRow: "머리글 행 토글",
  deleteTable: "표 삭제",
  mergeCells: "셀 병합",
  splitCell: "셀 분할",
  mergeCellsHint: "병합할 셀들을 마우스로 끌어 선택한 뒤 사용하세요",
  numberColumn: "맨 앞에 번호 열 추가",
  autoFitTable: "표 크기 자동 맞춤",
  numberColumnHeader: "번호",
  // panels & layout
  contents: "목차",
  noHeadings: "본문에 주제·부제·소제를 넣으면 여기에 목차가 생깁니다.",
  theme: "테마",
  documentTitle: "문서 제목",
  topBarColor: "상단바 색상",
  topBarTextColor: "상단바 글자색",
  sidebarColor: "사이드바 색상",
  sidebarTextColor: "사이드바 글자색",
  headingStyles: "제목 스타일 (색상·굵게·기울임)",
  linkColor: "링크 색상",
  tableBorderColor: "표 테두리 색상",
  tableHeaderBackground: "표 머리글 배경",
  codeBlockBackground: "코드 블록 배경",
  breadcrumbColor: "브레드크럼 배경",
  bodyTextColor: "본문 글자색",
  bodyFont: "본문 글꼴",
  bodyFontSize: "본문 글자 크기",
  resetTheme: "기본값으로 초기화",
  customColor: "사용자 지정",
  spellcheck: "맞춤법 검사",
  textColor: "글자 색상",
  cellBackground: "셀 배경색",
  noFill: "채우기 없음",
  removeColor: "색 제거",
  fill: "채우기",
  fontColor: "글자색",
  themeColors: "테마 색",
  standardColors: "표준 색",
  recentColors: "최근에 사용한 색",
  exportWord: "워드로 내려받기",
  find: "찾기",
  replace: "바꾸기",
  findPlaceholder: "찾을 내용",
  replacePlaceholder: "바꿀 내용",
  replaceOne: "바꾸기",
  replaceAll: "모두 바꾸기",
  matchCase: "대/소문자 구분",
  prevMatch: "이전",
  nextMatch: "다음",
  noMatches: "결과 없음",
  closeFind: "닫기",
  // file actions
  newDoc: "새 문서",
  open: "열기",
  save: "저장",
  saveAs: "다른 이름으로 저장",
  language: "언어",
  selectLanguage: "언어 선택",
  imageFromFile: "컴퓨터에서 업로드",
  imageFromUrl: "URL로 삽입",
  imageAlign: "정렬",
  alignLeft: "왼쪽",
  alignCenter: "가운데",
  alignRight: "오른쪽",
  imageWidth: "너비",
  imageAltText: "대체 텍스트",
  imageCaption: "캡션 (이미지 설명)",
  imageReset: "크기 초기화",
  imageConfirm: "확인",
  imageDelete: "삭제",
  deleteImageQuestion: "이 이미지를 삭제하시겠습니까?",
  topbarLogo: "상단바 로고(CI)",
  removeLogo: "제거",
  addLogo: "이미지 추가",
  changeLogo: "변경",
  newTab: "새 탭",
  closeTab: "탭 닫기",
  untitled: "제목 없음",
  discard: "저장 안 함",
  cancel: "취소",
  rows: "행",
  cols: "열",
  insert: "삽입",
  formatting: "서식 도구",
  blockStyle: "문단 스타일",
  codeLanguage: "코드 언어",
  tableTools: "표",
  statusSaved: "저장됨",
  statusUnsaved: "저장 안 됨",
  statusNew: "새 문서",
  exportMenu: "내보내기",
  exportWordItem: "워드 문서(.docx)",
  saveAsItem: "다른 이름으로 저장…",
  editTitleHint: "클릭해서 문서 제목 수정",
  themeTopbar: "상단바",
  themeSidebar: "사이드바",
  themeHeadings: "제목",
  themeBody: "본문",
  themeTablesCode: "표 · 코드",
  closePanel: "닫기",
  exportPdfItem: "PDF 문서(.pdf)",
  printItem: "인쇄…",
  recentDocs: "최근 문서",
  noRecentDocs: "최근에 연 문서가 없습니다.",
  clearRecentDocs: "목록 지우기",
  openOther: "다른 문서 열기…",
  ok: "확인",
  overwrite: "덮어쓰기",
  openFailed: "문서를 열 수 없습니다",
  saveFailed: "저장하지 못했습니다",
  saveFailedHint: "내용은 편집기에 그대로 있습니다. 다시 시도하거나 다른 위치에 저장하세요.",
  exportFailed: "내보내지 못했습니다",
  printFailed: "인쇄하지 못했습니다",
  errNoSpace: "디스크 공간이 부족합니다.",
  errNoPermission: "이 위치에 쓰거나 읽을 권한이 없거나, 파일이 읽기 전용입니다.",
  errBusy: "다른 프로그램이 파일을 사용하고 있습니다. 그 프로그램에서 파일을 닫고 다시 시도하세요.",
  errNotFound: "파일이나 폴더를 찾을 수 없습니다. 이동되었거나 삭제되었을 수 있습니다.",
  errUnknown: "예상하지 못한 문제가 생겼습니다.",
  fileChangedTitle: "다른 프로그램에서 이 파일을 변경했습니다",
  fileChangedOnDisk: "덮어쓰면 그 변경사항은 사라집니다. 둘 다 남기려면 취소한 뒤 다른 이름으로 저장하세요.",
  notDocDevFile: "DocumentDev로 저장한 .html 파일만 열 수 있습니다. 이 파일에는 편집 데이터가 없습니다.",
  newerFile: "이 버전에서 지원하지 않는 내용이 들어 있습니다. DocumentDev를 최신 버전으로 업데이트한 뒤 여세요.\n파일은 변경되지 않았습니다.",
  corruptFile: "파일의 편집 데이터가 손상되었습니다. 브라우저로 열면 내용은 볼 수 있을 수 있습니다.\n파일은 변경되지 않았습니다.",
  closeUnsavedTitle: "'{title}' 문서를 저장할까요?",
  closeUnsavedMessage: "저장하지 않으면 변경사항이 사라집니다.",
  recoverTitle: "저장하지 못한 문서가 있습니다",
  recoverMessage: "지난번에 앱이 비정상 종료되었습니다. 자동으로 보관된 다음 문서를 복구할까요?",
  recoverRestore: "복구",
  recoverDiscard: "삭제",
  linkTitle: "링크",
  linkLabel: "연결할 주소",
  linkInvalid: "웹 주소(https://…)나 메일 주소를 입력하세요.",
  linkRemoveHint: "비워 두면 링크가 해제됩니다",
  imageUrlTitle: "웹 그림 넣기",
  imageUrlLabel: "그림 주소",
  imageUrlInvalid: "https://로 시작하는 그림 주소를 입력하세요.",
  imageUrlNote: "웹 그림은 문서에 저장되지 않으므로, 읽는 사람이 인터넷에 연결되어 있어야 보입니다.",
  titlePlaceholder: "문서 제목",
  viewMode: "읽기 방식",
  viewModeScroll: "전체를 이어서 보기",
  viewModeSections: "주제(H1)별로 나눠 보기",
  viewModeHint: "내보낸 문서에 적용됩니다. 읽는 사람도 문서 안에서 바꿀 수 있습니다.",
  themeReading: "내보낸 문서",
  imagesLostTitle: "그림은 함께 가져오지 못했습니다",
  imagesLostMessage: "글과 표는 붙여넣었습니다. 그림은 원본에서 하나씩 선택해 복사한 뒤 붙여넣으세요.",
  statusSaving: "저장 중…",
  showContents: "목차 펼치기",
  hideContents: "목차 접기",
  rowMenu: "행",
  colMenu: "열",
  cellMenu: "셀",
  startTitle: "바로 쓰기 시작하거나, 여기서 고르세요",
  startTemplate: "인터페이스 정의서 서식",
  startTemplateHint: "개정 이력, 목록, 요청·응답 표가 준비된 문서",
  startOpen: "문서 열기",
  startOpenHint: "저장해 둔 .html 파일 (끌어다 놓아도 됩니다)",
  project: "프로젝트",
  projectOpen: "프로젝트 폴더 열기",
  projectOther: "다른 폴더 열기…",
  projectReveal: "탐색기에서 보기",
  projectClose: "프로젝트 닫기",
  projectNone: "문서가 든 폴더를 프로젝트로 열면, 문서 목록이 여기에 보이고 저장할 때마다 버전이 남습니다.",
  projectEmpty: "이 폴더에는 아직 문서가 없습니다. 새 문서를 이 폴더에 저장하면 여기에 나타납니다.",
  projectMissing: "프로젝트 폴더를 찾을 수 없습니다",
  startProjectHint: "문서 목록과 버전 기록을 폴더별로 관리",
  versions: "버전 기록",
  versionsNoProject: "프로젝트 폴더 안의 문서는 저장할 때마다 버전이 남습니다.",
  versionsOutside: "이 문서는 열려 있는 프로젝트 폴더 밖에 있어 버전이 남지 않습니다. 프로젝트 폴더에 저장하면 기록이 시작됩니다.",
  versionsUnsaved: "문서를 프로젝트 폴더에 저장하면 기록이 시작됩니다.",
  versionsNone: "아직 버전이 없습니다. 다음에 저장할 때부터 남습니다.",
  versionsNamedOnly: "남긴 버전만",
  versionAuto: "자동",
  versionMake: "버전 남기기",
  versionMakeOk: "남기기",
  versionLabel: "버전 이름",
  versionNote: "변경 내용 (선택)",
  versionNoteHint: "무엇이 바뀌었는지 적어 두세요",
  versionLabelEmpty: "버전 이름을 입력하세요.",
  versionLabelUsed: "이미 쓴 이름입니다. 다른 이름을 입력하세요.",
  versionFailed: "버전을 남기지 못했습니다",
  versionAutoFailed: "문서는 저장했지만 버전을 남기지 못했습니다",
  versionUnreadable: "이 버전을 읽을 수 없습니다",
  versionViewing: "예전 내용을 보고 있습니다. 문서는 바뀌지 않았습니다.",
  versionBack: "돌아가기",
  versionRestore: "되돌리기",
  versionRestoreTitle: "'{name}' 내용으로 되돌릴까요?",
  versionRestoreMessage: "지금 내용도 버전으로 남아 있어 다시 돌아올 수 있습니다. 확인한 뒤 저장하면 확정됩니다.",
  versionRestoreDirty: "저장하지 않은 지금 내용을 먼저 저장해 버전으로 남긴 뒤 되돌립니다. 확인한 뒤 저장하면 확정됩니다.",
  versionDelete: "완전히 삭제",
  versionDeleteTitle: "'{name}' 버전을 완전히 삭제할까요?",
  versionDeleteMessage: "되살릴 수 없습니다. 내용이 똑같은 다른 버전도 함께 삭제됩니다. 지금 문서는 바뀌지 않습니다.",
  versionDeleteFailed: "버전을 삭제하지 못했습니다",
  versionChangedSince: "{label} 이후 수정됨",
  errNewerStore: "이 폴더의 버전 기록은 더 새로운 DocumentDev에서 만들어졌습니다. 업데이트한 뒤 다시 시도하세요.",
  versionAddRevision: "개정 이력 표에도 한 줄 추가 (같은 버전이 이미 있으면 그대로 둡니다)",
  compare: "버전 비교",
  compareWithCurrent: "지금 문서와 비교",
  compareCurrent: "지금 문서",
  compareFrom: "이전",
  compareTo: "이후",
  compareCount: "바뀐 곳 {n}개",
  compareNone: "내용이 같습니다. 글자 색이나 굵기 같은 서식은 비교하지 않습니다.",
  compareStyling: "글자 색이나 굵기 같은 서식 변경은 표시하지 않습니다.",
  compareTitle: "문서 제목",
  compareTop: "문서 첫머리",
  compareRows: "{n}행",
  compareColumn: "열",
  compareReordered: "행 순서가 바뀜",
  compareEmpty: "빈칸",
  opAdded: "추가",
  opRemoved: "삭제",
  opChanged: "변경",
  opMoved: "이동",
  kindHeading: "제목",
  kindText: "글",
  kindCode: "코드",
  kindImage: "그림",
  kindDivider: "구분선",
  kindTable: "표",
  noteLevel: "제목 단계가 바뀜",
  noteLink: "링크 주소가 바뀜",
  noteImage: "그림이 바뀜",
  noteForm: "목록·인용 형태가 바뀜",
  noteHidden: "글은 같고 그림이나 링크가 바뀜",
  updateChecking: "업데이트를 확인하는 중…",
  updateNone: "최신 버전({version})을 쓰고 있습니다.",
  updateAvailable: "새 버전 {version}이 나왔습니다. 업데이트할까요?",
  updateDownloading: "새 버전을 내려받는 중입니다. 계속 작업하셔도 됩니다. {percent}%",
  updateReady: "새 버전 {version}을 적용할 준비가 됐습니다. 지금 다시 시작할까요?",
  updateError: "업데이트하지 못했습니다. 인터넷 연결을 확인하고 다시 시도하거나, 내려받기 페이지에서 직접 받으세요.",
  updateNotes: "바뀐 점",
  updateSkip: "이 버전 건너뛰기",
  updateLater: "나중에",
  updateNow: "업데이트",
  updatePage: "내려받기 페이지",
  updateOnExit: "종료할 때 적용",
  updateRestart: "다시 시작",
  crashTitle: "화면에 문제가 생겼습니다",
  crashMessage: "편집기를 다시 시작하면 자동으로 보관된 내용을 복구할 수 있습니다.",
  crashReload: "편집기 다시 시작",
  shortcutsTitle: "키보드 단축키",
  bodyContentPlaceholder: "여기에 내용을 입력하세요"
};
const en = {
  bold: "Bold",
  italic: "Italic",
  strike: "Strikethrough",
  inlineCode: "Inline code",
  h1: "Topic (H1)",
  h2: "Subtopic (H2)",
  h3: "Heading (H3)",
  h1Short: "Topic",
  h2Short: "Subtopic",
  h3Short: "Heading",
  paragraph: "Paragraph",
  bulletList: "Bullet list",
  orderedList: "Numbered list",
  blockquote: "Quote",
  codeBlock: "Code block",
  table: "Insert table",
  image: "Image",
  link: "Link",
  unlink: "Remove link",
  horizontalRule: "Divider",
  undo: "Undo",
  redo: "Redo",
  addRowBefore: "Add row above",
  addRowAfter: "Add row below",
  addColBefore: "Add column left",
  addColAfter: "Add column right",
  deleteRow: "Delete row",
  deleteCol: "Delete column",
  toggleHeaderRow: "Toggle header row",
  mergeCells: "Merge cells",
  splitCell: "Split cell",
  mergeCellsHint: "Drag across the cells to merge first",
  deleteTable: "Delete table",
  numberColumn: "Add number column at front",
  autoFitTable: "Auto-fit table",
  numberColumnHeader: "No",
  contents: "Contents",
  noHeadings: "Type a heading (H1/H2/H3) in the body and it will appear here.",
  theme: "Theme",
  documentTitle: "Document title",
  topBarColor: "Top bar color",
  topBarTextColor: "Top bar text color",
  sidebarColor: "Sidebar color",
  sidebarTextColor: "Sidebar text color",
  headingStyles: "Heading styles (color · bold · italic)",
  linkColor: "Link color",
  tableBorderColor: "Table border color",
  tableHeaderBackground: "Table header background",
  codeBlockBackground: "Code block background",
  breadcrumbColor: "Breadcrumb background",
  bodyTextColor: "Body text color",
  bodyFont: "Body font",
  bodyFontSize: "Body font size",
  resetTheme: "Reset to defaults",
  customColor: "Custom",
  spellcheck: "Spellcheck",
  textColor: "Text color",
  cellBackground: "Cell background",
  noFill: "No fill",
  removeColor: "Remove color",
  fill: "Fill",
  fontColor: "Font color",
  themeColors: "Theme colors",
  standardColors: "Standard colors",
  recentColors: "Recent colors",
  exportWord: "Download as Word",
  find: "Find",
  replace: "Replace",
  findPlaceholder: "Find",
  replacePlaceholder: "Replace with",
  replaceOne: "Replace",
  replaceAll: "Replace all",
  matchCase: "Match case",
  prevMatch: "Previous",
  nextMatch: "Next",
  noMatches: "No results",
  closeFind: "Close",
  newDoc: "New",
  open: "Open",
  save: "Save",
  saveAs: "Save As",
  language: "Language",
  selectLanguage: "Select language",
  imageFromFile: "Upload from computer",
  imageFromUrl: "Insert from URL",
  imageAlign: "Align",
  alignLeft: "Left",
  alignCenter: "Center",
  alignRight: "Right",
  imageWidth: "Width",
  imageAltText: "Alt text",
  imageCaption: "Caption",
  imageReset: "Reset size",
  imageConfirm: "OK",
  imageDelete: "Delete",
  deleteImageQuestion: "Delete this image?",
  topbarLogo: "Top bar logo (CI)",
  removeLogo: "Remove",
  addLogo: "Add image",
  changeLogo: "Change",
  newTab: "New tab",
  closeTab: "Close tab",
  untitled: "Untitled",
  discard: "Discard",
  cancel: "Cancel",
  rows: "Rows",
  cols: "Cols",
  insert: "Insert",
  formatting: "Formatting",
  blockStyle: "Paragraph style",
  codeLanguage: "Code language",
  tableTools: "Table",
  statusSaved: "Saved",
  statusUnsaved: "Unsaved changes",
  statusNew: "New document",
  exportMenu: "Export",
  exportWordItem: "Word document (.docx)",
  saveAsItem: "Save as…",
  editTitleHint: "Click to edit the document title",
  themeTopbar: "Top bar",
  themeSidebar: "Sidebar",
  themeHeadings: "Headings",
  themeBody: "Body",
  themeTablesCode: "Tables & code",
  closePanel: "Close",
  exportPdfItem: "PDF document (.pdf)",
  printItem: "Print…",
  recentDocs: "Recent documents",
  noRecentDocs: "No recently opened documents.",
  clearRecentDocs: "Clear list",
  openOther: "Open another document…",
  ok: "OK",
  overwrite: "Overwrite",
  openFailed: "The document can’t be opened",
  saveFailed: "The document wasn’t saved",
  saveFailedHint: "Your work is still in the editor. Try again, or save it somewhere else.",
  exportFailed: "The export didn’t finish",
  printFailed: "The document wasn’t printed",
  errNoSpace: "The disk is full.",
  errNoPermission: "You don’t have permission for this location, or the file is read-only.",
  errBusy: "Another program is using the file. Close it there and try again.",
  errNotFound: "The file or folder can’t be found. It may have been moved or deleted.",
  errUnknown: "Something unexpected went wrong.",
  fileChangedTitle: "Another program changed this file",
  fileChangedOnDisk: "Overwriting discards those changes. To keep both, cancel and use Save As.",
  notDocDevFile: "Only .html files saved by DocumentDev can be opened. This file has no editing data.",
  newerFile: "It contains something this version doesn’t support. Update DocumentDev, then open it again.\nThe file was not changed.",
  corruptFile: "The editing data in this file is damaged. You may still be able to read it in a browser.\nThe file was not changed.",
  closeUnsavedTitle: "Save “{title}”?",
  closeUnsavedMessage: "Your changes will be lost if you don’t save them.",
  recoverTitle: "Some documents weren’t saved",
  recoverMessage: "The app closed unexpectedly last time. Recover these automatically kept documents?",
  recoverRestore: "Recover",
  recoverDiscard: "Delete",
  linkTitle: "Link",
  linkLabel: "Address",
  linkInvalid: "Enter a web address (https://…) or an email address.",
  linkRemoveHint: "Leave empty to remove the link",
  imageUrlTitle: "Insert a web image",
  imageUrlLabel: "Image address",
  imageUrlInvalid: "Enter an image address that starts with https://.",
  imageUrlNote: "Web images aren’t stored in the document; readers need an internet connection to see them.",
  titlePlaceholder: "Document title",
  viewMode: "Reading view",
  viewModeScroll: "One continuous page",
  viewModeSections: "One topic (H1) at a time",
  viewModeHint: "Used by the exported document. Readers can switch it there too.",
  themeReading: "Exported document",
  imagesLostTitle: "The pictures didn’t come along",
  imagesLostMessage: "Text and tables were pasted. Copy each picture on its own in the original, then paste it here.",
  statusSaving: "Saving…",
  showContents: "Show contents",
  hideContents: "Hide contents",
  rowMenu: "Row",
  colMenu: "Column",
  cellMenu: "Cell",
  startTitle: "Just start writing, or pick one",
  startTemplate: "Interface specification",
  startTemplateHint: "With revision history, list, and request/response tables",
  startOpen: "Open a document",
  startOpenHint: "A saved .html file (you can also drop it here)",
  project: "Project",
  projectOpen: "Open a project folder",
  projectOther: "Open another folder…",
  projectReveal: "Show in file manager",
  projectClose: "Close project",
  projectNone: "Open a folder of documents as a project to list them here and keep a version every time you save.",
  projectEmpty: "There are no documents in this folder yet. Save a new document here and it will be listed.",
  projectMissing: "The project folder can’t be found",
  startProjectHint: "Documents and their version history, per folder",
  versions: "Version history",
  versionsNoProject: "Documents in a project folder keep a version every time you save.",
  versionsOutside: "This document is outside the open project folder, so no versions are kept. Save it into the project folder to start.",
  versionsUnsaved: "Save the document into the project folder to start its history.",
  versionsNone: "No versions yet. They are kept from the next save on.",
  versionsNamedOnly: "Named only",
  versionAuto: "Automatic",
  versionMake: "Name a version",
  versionMakeOk: "Keep",
  versionLabel: "Version name",
  versionNote: "What changed (optional)",
  versionNoteHint: "A note for later",
  versionLabelEmpty: "Enter a version name.",
  versionLabelUsed: "This name is already used. Enter another one.",
  versionFailed: "The version wasn’t kept",
  versionAutoFailed: "The document was saved, but no version was kept",
  versionUnreadable: "This version can’t be read",
  versionViewing: "You are looking at an earlier version. The document is unchanged.",
  versionBack: "Back",
  versionRestore: "Restore",
  versionRestoreTitle: "Restore “{name}”?",
  versionRestoreMessage: "The current content is kept as a version too, so you can come back. Save after checking to make it final.",
  versionRestoreDirty: "Your unsaved changes are saved and kept as a version first. Save after checking to make the restore final.",
  versionDelete: "Delete permanently",
  versionDeleteTitle: "Permanently delete “{name}”?",
  versionDeleteMessage: "This can’t be undone. Other versions with exactly the same content are deleted too. The current document doesn’t change.",
  versionDeleteFailed: "The version wasn’t deleted",
  versionChangedSince: "Changed since {label}",
  errNewerStore: "The version history in this folder was made by a newer DocumentDev. Update, then try again.",
  versionAddRevision: "Also add a row to the revision history table (left as is if the version is already listed)",
  compare: "Compare versions",
  compareWithCurrent: "Compare with the document now",
  compareCurrent: "Document now",
  compareFrom: "From",
  compareTo: "To",
  compareCount: "{n} changes",
  compareNone: "The content is the same. Styling such as colours and bold is not compared.",
  compareStyling: "Styling changes such as colours and bold are not shown.",
  compareTitle: "Document title",
  compareTop: "Start of the document",
  compareRows: "{n} rows",
  compareColumn: "Column",
  compareReordered: "Rows are in a different order",
  compareEmpty: "empty",
  opAdded: "Added",
  opRemoved: "Removed",
  opChanged: "Changed",
  opMoved: "Moved",
  kindHeading: "Heading",
  kindText: "Text",
  kindCode: "Code",
  kindImage: "Picture",
  kindDivider: "Divider",
  kindTable: "Table",
  noteLevel: "Heading level changed",
  noteLink: "Link address changed",
  noteImage: "Picture changed",
  noteForm: "List or quote form changed",
  noteHidden: "Same text; a picture or link changed",
  updateChecking: "Checking for updates…",
  updateNone: "You have the latest version ({version}).",
  updateAvailable: "Version {version} is available. Update now?",
  updateDownloading: "Downloading the new version. You can keep working. {percent}%",
  updateReady: "Version {version} is ready. Restart now to apply it?",
  updateError: "The update didn’t work. Check your connection and try again, or get it from the download page.",
  updateNotes: "What’s new",
  updateSkip: "Skip this version",
  updateLater: "Later",
  updateNow: "Update",
  updatePage: "Download page",
  updateOnExit: "Apply when I close",
  updateRestart: "Restart",
  crashTitle: "Something went wrong on this screen",
  crashMessage: "Restart the editor to recover the automatically kept version.",
  crashReload: "Restart the editor",
  shortcutsTitle: "Keyboard shortcuts",
  bodyContentPlaceholder: "Write your document here. Use the toolbar above to insert headings, tables, code blocks and images."
};
const DICTS = { ko, en };
const I18nContext = reactExports.createContext({ lang: "ko", t: (k) => ko[k] });
function I18nProvider({
  lang,
  children
}) {
  const t = (key) => DICTS[lang][key] ?? key;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(I18nContext.Provider, { value: { lang, t }, children });
}
function useI18n() {
  return reactExports.useContext(I18nContext);
}
const MAX = 8;
function TableGridPicker({
  onPick
}) {
  const { t } = useI18n();
  const [hover, setHover] = reactExports.useState({ rows: 0, cols: 0 });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid-picker", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid-picker-cells", children: Array.from({ length: MAX }).map(
      (_, r) => Array.from({ length: MAX }).map((__, c) => {
        const active = r < hover.rows && c < hover.cols;
        return /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: `grid-cell ${active ? "active" : ""}`,
            onMouseEnter: () => setHover({ rows: r + 1, cols: c + 1 }),
            onClick: () => onPick(r + 1, c + 1)
          },
          `${r}-${c}`
        );
      })
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid-picker-label", children: hover.rows > 0 ? `${hover.rows} × ${hover.cols}` : `${t("rows")} × ${t("cols")}` })
  ] });
}
const PRESET_COLORS = [
  // grayscale
  "#ffffff",
  "#f3f4f6",
  "#e5e7eb",
  "#9ca3af",
  "#6b7280",
  "#374151",
  "#1f2937",
  "#000000",
  // blues (doc default family)
  "#eff6ff",
  "#bfdbfe",
  "#60a5fa",
  "#3b82f6",
  "#2563eb",
  "#1f3a5f",
  "#2f5f8f",
  "#0ea5e9",
  // greens / teals
  "#ecfdf5",
  "#86efac",
  "#22c55e",
  "#10b981",
  "#0d9488",
  "#14b8a6",
  "#06b6d4",
  "#155e75",
  // warm / accent
  "#fef9c3",
  "#fde047",
  "#f59e0b",
  "#f97316",
  "#ef4444",
  "#dc2626",
  "#a855f7",
  "#ec4899"
];
function ColorField({
  label,
  value,
  onChange
}) {
  const { t } = useI18n();
  const [open, setOpen] = reactExports.useState(false);
  const ref = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "color-field", ref, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "theme-row", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: label }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          className: "color-current",
          style: { background: value },
          title: value,
          onClick: () => setOpen((o) => !o)
        }
      )
    ] }),
    open && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "color-palette", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "color-grid", children: PRESET_COLORS.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          className: `color-swatch ${c.toLowerCase() === value.toLowerCase() ? "active" : ""}`,
          style: { background: c },
          title: c,
          onClick: () => {
            onChange(c);
            setOpen(false);
          }
        },
        c
      )) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "color-custom", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("customColor") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "color", value, onChange: (e) => onChange(e.target.value) })
      ] })
    ] })
  ] });
}
const PATHS = {
  undo: ["M9 14 4 9l5-5", "M4 9h10.5a5.5 5.5 0 0 1 0 11H11"],
  redo: ["m15 14 5-5-5-5", "M20 9H9.5a5.5 5.5 0 0 0 0 11H13"],
  bold: ["M7 5h6a3.5 3.5 0 0 1 0 7H7z", "M7 12h7a3.5 3.5 0 0 1 0 7H7z"],
  italic: ["M19 4h-9", "M14 20H5", "M15 4 9 20"],
  strike: ["M16 6.5C15.3 5 13.9 4 12 4c-2.5 0-4.5 1.4-4.5 3.6 0 1.6 1 2.6 3 3.4", "M4 12h16", "M15.5 14.5c.4.5.5 1 .5 1.7 0 2.3-2 3.8-4.7 3.8-2.1 0-3.8-1-4.6-2.7"],
  textColor: ["M6.5 16 12 4l5.5 12", "M8.4 12h7.2"],
  bulletList: ["M9 6h11", "M9 12h11", "M9 18h11"],
  orderedList: ["M10 6h10", "M10 12h10", "M10 18h10", "M4 4.5 5.2 4v4.5", "M4 14.2c.3-.5.8-.7 1.3-.7.8 0 1.3.5 1.3 1.1 0 1.1-2.6 1.6-2.6 3.4h2.7"],
  quote: ["M9.5 7H5v5h4.5v1.5A3.5 3.5 0 0 1 6 17", "M19 7h-4.5v5H19v1.5a3.5 3.5 0 0 1-3.5 3.5"],
  divider: ["M3 12h18", "M8 6h8", "M8 18h8"],
  inlineCode: ["m9 8-4 4 4 4", "m15 8 4 4-4 4"],
  codeBlock: ["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "m10 9.5-2.5 2.5 2.5 2.5", "m14 9.5 2.5 2.5-2.5 2.5"],
  table: ["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M4 9.5h16", "M4 14.75h16", "M10 9.5V20"],
  image: ["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "m4 16 4.5-4.5a1.5 1.5 0 0 1 2 0L17 18", "m14 15 1.5-1.5a1.5 1.5 0 0 1 2 0L20 16"],
  link: ["M10 13.5a4.5 4.5 0 0 0 6.4.4l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4l-1.3 1.3", "M14 10.5a4.5 4.5 0 0 0-6.4-.4l-2.8 2.8a4.5 4.5 0 0 0 6.4 6.4l1.3-1.3"],
  palette: ["M12 3.5a8.5 8.5 0 1 0 0 17c1 0 1.6-.7 1.6-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.9.7-1.5 1.5-1.5h1.9a4.3 4.3 0 0 0 4.3-4.3c0-4.2-3.8-7.6-8.5-7.6z"],
  search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "m20 20-4-4"],
  folder: ["M4 6a1 1 0 0 1 1-1h4.5l2 2H19a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"],
  compare: ["M5 4h4v16H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4", "M12 2.5v19", "M15.5 12h2.5"],
  history: ["M4 12a8 8 0 1 0 2.6-5.9L4 8.5", "M4 4v4.5h4.5", "M12 8v4.3l3 1.8"],
  file: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5"],
  plus: ["M12 5v14", "M5 12h14"],
  filePlus: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5", "M12 11.5v6", "M9 14.5h6"],
  folderOpen: ["M4 19V6a1 1 0 0 1 1-1h4.5l2 2H18a1 1 0 0 1 1 1v2", "M4 19l2.6-7.2a1 1 0 0 1 .9-.8H21l-2.7 7.3a1 1 0 0 1-.9.7z"],
  save: ["M5 4h11l4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M8 4v4.5h7V4", "M7.5 20v-6h9v6"],
  download: ["M12 4v11", "m7.5 10.5 4.5 4.5 4.5-4.5", "M5 20h14"],
  chevronDown: ["m7 10 5 5 5-5"],
  chevronUp: ["m7 14 5-5 5 5"],
  close: ["m6 6 12 12", "M18 6 6 18"],
  sidebar: ["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M9.5 4v16"],
  matchCase: ["M3 17 6.5 7l3.5 10", "M4.3 13.5h4.4", "M14 11.3c.5-.6 1.3-1 2.2-1 1.5 0 2.3.9 2.3 2.3V17", "M18.5 14.2h-2.4c-1.3 0-2.1.6-2.1 1.5s.7 1.4 1.7 1.4c1.6 0 2.8-1.1 2.8-2.9"],
  check: ["m5 12.5 4.5 4.5L19 7.5"],
  trash: ["M4 7h16", "M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2", "M6.5 7l.8 12a1 1 0 0 0 1 1h7.4a1 1 0 0 0 1-1l.8-12"],
  alignLeft: ["M4 6h16", "M4 10h9", "M4 14h16", "M4 18h9"],
  alignCenter: ["M4 6h16", "M7.5 10h9", "M4 14h16", "M7.5 18h9"],
  alignRight: ["M4 6h16", "M11 10h9", "M4 14h16", "M11 18h9"]
};
const DOTS = {
  bulletList: [
    [4.5, 6],
    [4.5, 12],
    [4.5, 18]
  ],
  palette: [
    [8, 11],
    [10.5, 7.5],
    [14.5, 7.5]
  ]
};
function Icon({
  name,
  size = 18,
  className
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.75,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      focusable: "false",
      children: [
        PATHS[name].map((d) => /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d }, d)),
        DOTS[name]?.map(([cx, cy]) => /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx, cy, r: 1.25, fill: "currentColor", stroke: "none" }, `${cx}-${cy}`))
      ]
    }
  );
}
function AppMark({ size = 24 }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "1", y: "1", width: "22", height: "22", rx: "5", fill: "#1F3A5F" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "4.5", y: "4.5", width: "15", height: "3", rx: "1.2", fill: "#fff" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "4.5", y: "9.5", width: "4.5", height: "10", rx: "1.2", fill: "#fff", opacity: ".45" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "10.5", y: "9.5", width: "9", height: "2", rx: "1", fill: "#7FB0F0" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "10.5", y: "13.25", width: "9", height: "1.5", rx: ".75", fill: "#fff", opacity: ".7" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "10.5", y: "16.5", width: "6.5", height: "1.5", rx: ".75", fill: "#fff", opacity: ".7" })
  ] });
}
const useDialogs = create(() => ({ queue: [] }));
let seq = 0;
function push(req) {
  return new Promise((resolve) => {
    seq += 1;
    useDialogs.setState((s) => ({ queue: [...s.queue, { ...req, id: seq, resolve }] }));
  });
}
function isDialogOpen() {
  return useDialogs.getState().queue.length > 0;
}
async function askChoice(o) {
  return (await push(o)).button;
}
async function showAlert(o) {
  await push({ title: o.title, message: o.message, buttons: [{ value: "ok", label: o.ok, kind: "primary" }] });
}
async function askText(o) {
  return (await askFields(o))?.value ?? null;
}
async function askFields(o) {
  const r = await push({
    title: o.title,
    buttons: [
      { value: "ok", label: o.ok, kind: "primary" },
      { value: "cancel", label: o.cancel }
    ],
    input: { label: o.label, hint: o.hint, initial: o.initial ?? "", placeholder: o.placeholder, validate: o.validate, second: o.second, check: o.check }
  });
  return r.button === "ok" ? { value: r.value, second: r.second, checked: r.checked } : null;
}
function DialogHost() {
  const req = useDialogs((s) => s.queue[0]);
  return req ? /* @__PURE__ */ jsxRuntimeExports.jsx(DialogView, { req }, req.id) : null;
}
function DialogView({ req }) {
  const { t } = useI18n();
  const [value, setValue] = reactExports.useState(req.input?.initial ?? "");
  const [second, setSecond] = reactExports.useState(req.input?.second?.initial ?? "");
  const [checked, setChecked] = reactExports.useState(req.input?.check?.initial ?? false);
  const [error, setError] = reactExports.useState(null);
  const boxRef = reactExports.useRef(null);
  const inputRef = reactExports.useRef(null);
  const defaultRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    const before = document.activeElement;
    if (inputRef.current) inputRef.current.select();
    else defaultRef.current?.focus();
    return () => before?.focus?.();
  }, []);
  const finish = (button) => {
    if (button === req.buttons[0].value && req.input?.validate) {
      const problem = req.input.validate(value);
      if (problem) {
        setError(problem);
        inputRef.current?.focus();
        return;
      }
    }
    useDialogs.setState((s) => ({ queue: s.queue.filter((r) => r.id !== req.id) }));
    req.resolve({ button, value, second, checked });
  };
  const onKeyDown = (e) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      finish(null);
    } else if (e.key === "Enter" && e.target === inputRef.current && !e.nativeEvent.isComposing) {
      e.preventDefault();
      finish(req.buttons[0].value);
    } else if (e.key === "Tab") {
      const items = Array.from(boxRef.current?.querySelectorAll("input, textarea, button") ?? []);
      const i = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "modal-overlay", onKeyDown, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "modal", role: "alertdialog", "aria-modal": "true", "aria-labelledby": "dlg-title", "aria-describedby": "dlg-msg", ref: boxRef, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "modal-title", id: "dlg-title", children: req.title }),
    req.message && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "modal-message", id: "dlg-msg", children: req.message }),
    req.input && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "modal-field", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: req.input.label }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          ref: inputRef,
          autoFocus: true,
          type: "text",
          spellCheck: false,
          value,
          placeholder: req.input.placeholder,
          "aria-invalid": error !== null,
          onChange: (e) => {
            setValue(e.target.value);
            setError(null);
          }
        }
      ),
      error ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "modal-error", role: "alert", children: error }) : req.input.hint && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "modal-hint", children: req.input.hint })
    ] }),
    req.input?.second && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "modal-field", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: req.input.second.label }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("textarea", { rows: 3, value: second, placeholder: req.input.second.placeholder, onChange: (e) => setSecond(e.target.value) })
    ] }),
    req.input?.check && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "modal-check", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "checkbox", checked, onChange: (e) => setChecked(e.target.checked) }),
      req.input.check.label
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "modal-actions", children: [...req.buttons].reverse().map((b) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        ref: b === req.buttons[0] ? defaultRef : void 0,
        type: "button",
        className: `modal-btn ${b.kind ? `modal-btn-${b.kind}` : ""}`,
        onClick: () => finish(b.value),
        children: b.label || t("cancel")
      },
      b.value
    )) })
  ] }) });
}
function normalizeLink(input) {
  const s = input.trim();
  if (!s || /\s/.test(s)) return null;
  if (s.startsWith("#")) return s.length > 1 ? s : null;
  if (/^(mailto|tel):.+/i.test(s)) return s;
  if (/^[^@/:]+@[^@/:]+\.[^@/:]+$/.test(s)) return `mailto:${s}`;
  const local = /^(localhost|\d{1,3}(\.\d{1,3}){3})(?=[:/]|$)/i.test(s);
  const url = /^https?:\/\//i.test(s) ? s : /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(s) ? null : `${local ? "http" : "https"}://${s}`;
  if (!url) return null;
  try {
    return new URL(url).hostname ? url : null;
  } catch {
    return null;
  }
}
function normalizeWebUrl(input) {
  const url = normalizeLink(input);
  return url && /^https?:/i.test(url) ? url : null;
}
function findTable(state) {
  const { $from } = state.selection;
  for (let d = $from.depth; d > 0; d--) {
    if ($from.node(d).type.name === "table") return { table: $from.node(d), pos: $from.before(d) };
  }
  return null;
}
function addNumberColumn(editor, headerLabel) {
  const found = findTable(editor.state);
  if (!found) return false;
  const { table: table2, pos } = found;
  const { tableCell, tableHeader, paragraph } = editor.schema.nodes;
  const map = TableMap.get(table2);
  const first = (row) => table2.nodeAt(map.map[row * map.width]);
  const isHeaderRow = (row) => table2.child(row).childCount > 0 && first(row).type === tableHeader;
  const numberText = (n2) => paragraph.create(null, editor.schema.text(n2));
  const hasNumbers = isHeaderRow(0) && first(0).textContent.trim() === headerLabel.trim();
  const tr = editor.state.tr;
  let n = 0;
  const edits = [];
  if (hasNumbers) {
    for (let row = 0; row < map.height; row++) {
      const cellPos = map.map[row * map.width];
      if (isHeaderRow(row) || row > 0 && map.map[(row - 1) * map.width] === cellPos) continue;
      const label = String(++n);
      const from = pos + 1 + cellPos + 1;
      const size = first(row).content.size;
      edits.push(() => tr.replaceWith(from, from + size, numberText(label)));
    }
  } else {
    let rowPos = pos + 1;
    for (let row = 0; row < map.height; row++) {
      const header = isHeaderRow(row);
      const text2 = header ? row === 0 ? headerLabel : "" : String(++n);
      const at = rowPos + 1;
      const cell = (header ? tableHeader : tableCell).create(null, text2 ? numberText(text2) : paragraph.create());
      edits.push(() => tr.insert(at, cell));
      rowPos += table2.child(row).nodeSize;
    }
  }
  edits.reverse().forEach((edit) => edit());
  if (tr.docChanged) editor.view.dispatch(closeHistory(tr));
  return true;
}
const NUMBER_COL_WIDTH = 68;
const MIN_COL_WIDTH = 40;
function autoFitTable(editor, numberLabel) {
  const { state, view } = editor;
  const found = findTable(state);
  if (!found) return false;
  const { table: table2, pos } = found;
  const map = TableMap.get(table2);
  const n = map.width;
  const dom = view.nodeDOM(pos);
  const tableEl = dom && (dom.tagName === "TABLE" ? dom : dom.querySelector("table"));
  if (!tableEl) return false;
  const cols = Array.from(tableEl.querySelectorAll("col"));
  const prev = { widths: cols.map((c) => c.style.width), layout: tableEl.style.tableLayout, width: tableEl.style.width, min: tableEl.style.minWidth };
  cols.forEach((c) => c.style.width = "");
  tableEl.style.tableLayout = "auto";
  tableEl.style.width = "100%";
  tableEl.style.minWidth = "";
  const total = tableEl.getBoundingClientRect().width;
  const measured = Array.from({ length: n }, (_, col) => {
    for (let row = 0; row < map.height; row++) {
      const cellPos = map.map[row * n + col];
      if (table2.nodeAt(cellPos).attrs.colspan === 1) {
        return view.nodeDOM(pos + 1 + cellPos).getBoundingClientRect().width;
      }
    }
    return total / n;
  });
  cols.forEach((c, i) => c.style.width = prev.widths[i]);
  tableEl.style.tableLayout = prev.layout;
  tableEl.style.width = prev.width;
  tableEl.style.minWidth = prev.min;
  const sum = measured.reduce((a, b) => a + b, 0);
  if (!sum) return false;
  const hasNumbers = n > 1 && table2.nodeAt(map.map[0]).textContent.trim() === numberLabel.trim();
  const scale = hasNumbers ? (total - NUMBER_COL_WIDTH) / Math.max(1, sum - measured[0]) : total / sum;
  const widths = measured.map(
    (w, i) => hasNumbers && i === 0 ? NUMBER_COL_WIDTH : Math.max(MIN_COL_WIDTH, Math.round(w * scale))
  );
  const tr = state.tr;
  for (const cellPos of new Set(map.map)) {
    const cell = table2.nodeAt(cellPos);
    const left = map.findCell(cellPos).left;
    tr.setNodeMarkup(pos + 1 + cellPos, void 0, {
      ...cell.attrs,
      colwidth: widths.slice(left, left + cell.attrs.colspan)
    });
  }
  view.dispatch(closeHistory(tr));
  return true;
}
function Btn({ onClick, active, disabled, title, className, children }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "button",
    {
      type: "button",
      className: `tb-btn ${active ? "active" : ""} ${className ?? ""}`,
      title,
      "aria-label": title,
      "aria-pressed": active === void 0 ? void 0 : active,
      disabled,
      onMouseDown: (e) => e.preventDefault(),
      onClick,
      children
    }
  );
}
function useAnchoredStyle(open, hostRef, width = 220) {
  const [style, setStyle] = reactExports.useState();
  reactExports.useLayoutEffect(() => {
    if (!open || !hostRef.current) return;
    const r = hostRef.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    setStyle({ position: "fixed", top: r.bottom + 6, left });
  }, [open, hostRef, width]);
  return style;
}
function useOutsideClose(open, setOpen) {
  const ref = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);
  return ref;
}
function ToolbarMenu({ label, entries }) {
  const [open, setOpen] = reactExports.useState(false);
  const ref = useOutsideClose(open, setOpen);
  const pos = useAnchoredStyle(open, ref, 220);
  const onKeyDown = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = Array.from(e.currentTarget.querySelectorAll('[role="menuitem"]:not(:disabled)'));
    const i = items.indexOf(document.activeElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-popover-host", ref, onKeyDown, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        className: `tb-btn tb-btn-menu ${open ? "active" : ""}`,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        onMouseDown: (e) => e.preventDefault(),
        onClick: () => setOpen(!open),
        children: [
          label,
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "chevronDown", size: 14 })
        ]
      }
    ),
    open && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tb-popover tb-menu", role: "menu", "aria-label": label, style: pos, children: (typeof entries === "function" ? entries() : entries).map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        role: "menuitem",
        className: `tb-menu-item ${m.danger ? "danger" : ""}`,
        disabled: m.disabled,
        title: m.disabled ? m.hint : void 0,
        onMouseDown: (e) => e.preventDefault(),
        onClick: () => {
          setOpen(false);
          m.run();
        },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tb-menu-ico", children: m.icon }),
          m.label
        ]
      },
      m.label
    )) })
  ] });
}
const GREEN = "currentColor";
const RED = "#C2410C";
const BLUE = "currentColor";
function Svg({ size = 18, children }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { width: size, height: size, viewBox: "0 0 20 20", fill: "none", "aria-hidden": "true", children });
}
function RowFrame() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { stroke: "currentColor", strokeWidth: "1.4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3", y: "3", width: "14", height: "14", rx: "1.5" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "3", y1: "7.67", x2: "17", y2: "7.67" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "3", y1: "12.33", x2: "17", y2: "12.33" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "10", y1: "3", x2: "10", y2: "17" })
  ] });
}
function ColFrame() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { stroke: "currentColor", strokeWidth: "1.4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3", y: "3", width: "14", height: "14", rx: "1.5" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "7.67", y1: "3", x2: "7.67", y2: "17" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "12.33", y1: "3", x2: "12.33", y2: "17" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "3", y1: "10", x2: "17", y2: "10" })
  ] });
}
function Band(props) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: props.x, y: props.y, width: props.w, height: props.h, fill: props.color, opacity: "0.22" });
}
function Badge({ cx, cy, sign, color }) {
  const x = Number(cx);
  const y = Number(cy);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: x, cy: y, r: "3.9", fill: color, stroke: "var(--chrome-surface, #fff)", strokeWidth: "1.2" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: x - 1.8, y1: y, x2: x + 1.8, y2: y, stroke: "var(--chrome-surface, #fff)", strokeWidth: "1.3", strokeLinecap: "round" }),
    sign === "+" && /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: x, y1: y - 1.8, x2: x, y2: y + 1.8, stroke: "var(--chrome-surface, #fff)", strokeWidth: "1.3", strokeLinecap: "round" })
  ] });
}
function InsertRowAbove(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Svg, { ...p2, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Band, { x: "3.6", y: "3.6", w: "12.8", h: "3.47", color: GREEN }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(RowFrame, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { cx: "16.5", cy: "3.5", sign: "+", color: GREEN })
  ] });
}
function InsertRowBelow(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Svg, { ...p2, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Band, { x: "3.6", y: "12.93", w: "12.8", h: "3.47", color: GREEN }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(RowFrame, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { cx: "16.5", cy: "16.5", sign: "+", color: GREEN })
  ] });
}
function DeleteRow(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Svg, { ...p2, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Band, { x: "3.6", y: "8.27", w: "12.8", h: "3.46", color: RED }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(RowFrame, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { cx: "16.5", cy: "10", sign: "-", color: RED })
  ] });
}
function InsertColLeft(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Svg, { ...p2, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Band, { x: "3.6", y: "3.6", w: "3.47", h: "12.8", color: GREEN }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ColFrame, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { cx: "3.5", cy: "3.5", sign: "+", color: GREEN })
  ] });
}
function InsertColRight(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Svg, { ...p2, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Band, { x: "12.93", y: "3.6", w: "3.47", h: "12.8", color: GREEN }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ColFrame, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { cx: "16.5", cy: "3.5", sign: "+", color: GREEN })
  ] });
}
function DeleteColumn(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Svg, { ...p2, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Band, { x: "8.27", y: "3.6", w: "3.46", h: "12.8", color: RED }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ColFrame, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { cx: "10", cy: "16.5", sign: "-", color: RED })
  ] });
}
function HeaderRow(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Svg, { ...p2, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3.6", y: "3.6", width: "12.8", height: "3.47", fill: BLUE, opacity: "0.55" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(RowFrame, {})
  ] });
}
function DeleteTable(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Svg, { ...p2, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(RowFrame, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "6", y1: "6", x2: "14", y2: "14", stroke: RED, strokeWidth: "1.8", strokeLinecap: "round" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "14", y1: "6", x2: "6", y2: "14", stroke: RED, strokeWidth: "1.8", strokeLinecap: "round" })
  ] });
}
function AutoFitTable(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Svg, { ...p2, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(ColFrame, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { stroke: BLUE, strokeWidth: "1.3", strokeLinecap: "round", strokeLinejoin: "round", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "5", y1: "10", x2: "8", y2: "10" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M6.4 8.6 5 10l1.4 1.4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "15", y1: "10", x2: "12", y2: "10" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M13.6 8.6 15 10l-1.4 1.4" })
    ] })
  ] });
}
function MergeCells(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Svg, { ...p2, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round", strokeLinejoin: "round", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3", y: "3", width: "14", height: "14", rx: "1.5" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "10", y1: "3", x2: "10", y2: "6.5" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "10", y1: "13.5", x2: "10", y2: "17" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5.5 10h3M7.3 8.4 8.8 10l-1.5 1.6" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M14.5 10h-3M12.7 8.4 11.2 10l1.5 1.6" })
  ] }) });
}
function SplitCell(p2) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(Svg, { ...p2, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { stroke: "currentColor", strokeWidth: "1.4", fill: "none", strokeLinecap: "round", strokeLinejoin: "round", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3", y: "3", width: "14", height: "14", rx: "1.5" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "10", y1: "3", x2: "10", y2: "17", strokeDasharray: "2 1.6" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8.3 10h-3M6.8 8.4 5.2 10l1.6 1.6" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M11.7 10h3M13.2 8.4 14.8 10l-1.6 1.6" })
  ] }) });
}
function TableTools({ editor }) {
  const { t } = useI18n();
  const chain = () => editor.chain().focus();
  const rows = [
    { label: t("addRowBefore"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertRowAbove, {}), run: () => chain().addRowBefore().run() },
    { label: t("addRowAfter"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertRowBelow, {}), run: () => chain().addRowAfter().run() },
    { label: t("toggleHeaderRow"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(HeaderRow, {}), run: () => chain().toggleHeaderRow().run() },
    { label: t("deleteRow"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(DeleteRow, {}), run: () => chain().deleteRow().run(), danger: true }
  ];
  const cols = [
    { label: t("addColBefore"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertColLeft, {}), run: () => chain().addColumnBefore().run() },
    { label: t("addColAfter"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertColRight, {}), run: () => chain().addColumnAfter().run() },
    { label: t("numberColumn"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tb-no", children: "№" }), run: () => addNumberColumn(editor, t("numberColumnHeader")) },
    { label: t("deleteCol"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(DeleteColumn, {}), run: () => chain().deleteColumn().run(), danger: true }
  ];
  const cells = () => [
    { label: t("mergeCells"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(MergeCells, {}), run: () => chain().mergeCells().run(), disabled: !editor.can().mergeCells(), hint: t("mergeCellsHint") },
    { label: t("splitCell"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(SplitCell, {}), run: () => chain().splitCell().run(), disabled: !editor.can().splitCell() }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-group tb-context", role: "group", "aria-label": t("tableTools"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tb-context-label", children: t("tableTools") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => chain().addRowAfter().run(), title: t("addRowAfter"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertRowBelow, {}) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => chain().addColumnAfter().run(), title: t("addColAfter"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertColRight, {}) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tb-mini-sep" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ToolbarMenu, { label: t("rowMenu"), entries: rows }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ToolbarMenu, { label: t("colMenu"), entries: cols }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ToolbarMenu, { label: t("cellMenu"), entries: cells }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tb-mini-sep" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => autoFitTable(editor, t("numberColumnHeader")), title: t("autoFitTable"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(AutoFitTable, {}) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => chain().deleteTable().run(), title: t("deleteTable"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(DeleteTable, {}) })
  ] });
}
function TextColorControl({ editor }) {
  const { t } = useI18n();
  const [open, setOpen] = reactExports.useState(false);
  const ref = useOutsideClose(open, setOpen);
  const pos = useAnchoredStyle(open, ref, 216);
  const current = useEditorState({
    editor,
    selector: ({ editor: editor2 }) => editor2.getAttributes("textStyle").color || ""
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-popover-host", ref, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Btn, { onClick: () => setOpen(!open), active: open, title: t("textColor"), className: "tb-btn-color", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "textColor" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tb-color-bar", style: { background: current || "currentColor" } })
    ] }),
    open && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-popover color-palette", style: pos, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "color-grid", children: PRESET_COLORS.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          className: `color-swatch ${c === current ? "active" : ""}`,
          style: { background: c },
          title: c,
          "aria-label": c,
          onMouseDown: (e) => e.preventDefault(),
          onClick: () => {
            editor.chain().focus().setColor(c).run();
            setOpen(false);
          }
        },
        c
      )) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          className: "tb-popover-action",
          onMouseDown: (e) => e.preventDefault(),
          onClick: () => {
            editor.chain().focus().unsetColor().run();
            setOpen(false);
          },
          children: t("removeColor")
        }
      )
    ] })
  ] });
}
function ImageInsertControl({ editor }) {
  const { t } = useI18n();
  const [open, setOpen] = reactExports.useState(false);
  const ref = useOutsideClose(open, setOpen);
  const pos = useAnchoredStyle(open, ref, 200);
  const fromFile = async () => {
    setOpen(false);
    const res = await window.api.openImage();
    if (res.canceled || !res.dataUri) return;
    const src = await downscaleDataUri(res.dataUri);
    editor.chain().focus().setImage({ src }).run();
  };
  const fromUrl = async () => {
    setOpen(false);
    const typed = await askText({
      title: t("imageUrlTitle"),
      label: t("imageUrlLabel"),
      hint: t("imageUrlNote"),
      placeholder: "https://",
      ok: t("insert"),
      cancel: t("cancel"),
      validate: (v) => normalizeWebUrl(v) ? null : t("imageUrlInvalid")
    });
    if (typed !== null) editor.chain().focus().setImage({ src: normalizeWebUrl(typed) }).run();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-popover-host", ref, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => setOpen(!open), active: open, title: t("image"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "image" }) }),
    open && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-popover tb-menu", role: "menu", style: pos, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", role: "menuitem", className: "tb-menu-item", onMouseDown: (e) => e.preventDefault(), onClick: () => void fromFile(), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "folderOpen", size: 16 }),
        t("imageFromFile")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", role: "menuitem", className: "tb-menu-item", onMouseDown: (e) => e.preventDefault(), onClick: () => void fromUrl(), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "link", size: 16 }),
        t("imageFromUrl")
      ] })
    ] })
  ] });
}
function TableInsertControl({ editor, inTable }) {
  const { t } = useI18n();
  const [open, setOpen] = reactExports.useState(false);
  const ref = useOutsideClose(open, setOpen);
  const pos = useAnchoredStyle(open, ref, 200);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-popover-host", ref, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => setOpen(!open), active: open || inTable, title: t("table"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "table" }) }),
    open && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tb-popover", style: pos, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      TableGridPicker,
      {
        onPick: (rows, cols) => {
          editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
          setOpen(false);
        }
      }
    ) })
  ] });
}
function Toolbar({
  editor,
  themeOpen,
  onToggleTheme,
  onFind,
  versionsOpen,
  onToggleVersions
}) {
  const { t } = useI18n();
  const s = useEditorState({
    editor,
    selector: ({ editor: editor2 }) => ({
      canUndo: editor2.can().undo(),
      canRedo: editor2.can().redo(),
      paragraph: editor2.isActive("paragraph"),
      h1: editor2.isActive("heading", { level: 1 }),
      h2: editor2.isActive("heading", { level: 2 }),
      h3: editor2.isActive("heading", { level: 3 }),
      bold: editor2.isActive("bold"),
      italic: editor2.isActive("italic"),
      strike: editor2.isActive("strike"),
      code: editor2.isActive("code"),
      bulletList: editor2.isActive("bulletList"),
      orderedList: editor2.isActive("orderedList"),
      blockquote: editor2.isActive("blockquote"),
      inCodeBlock: editor2.isActive("codeBlock"),
      codeLang: editor2.getAttributes("codeBlock").language || "plaintext",
      inTable: editor2.isActive("table"),
      link: editor2.isActive("link")
    })
  });
  const editLink = async () => {
    const current = editor.getAttributes("link").href ?? "";
    const typed = await askText({
      title: t("linkTitle"),
      label: t("linkLabel"),
      hint: current ? t("linkRemoveHint") : void 0,
      initial: current,
      placeholder: "https://",
      ok: t("ok"),
      cancel: t("cancel"),
      validate: (v) => normalizeLink(v) || current && !v.trim() ? null : t("linkInvalid")
    });
    if (typed === null) return;
    const chain = editor.chain().focus();
    const href = normalizeLink(typed);
    if (!href) chain.extendMarkRange("link").unsetLink().run();
    else if (current) chain.extendMarkRange("link").setLink({ href }).run();
    else if (editor.state.selection.empty) {
      chain.insertContent({ type: "text", text: typed.trim(), marks: [{ type: "link", attrs: { href } }] }).run();
    } else chain.setLink({ href }).run();
  };
  const blockStyles = [
    { key: "p", label: t("paragraph"), title: t("paragraph"), active: s.paragraph, run: () => editor.chain().focus().setParagraph().run() },
    { key: "h1", label: t("h1Short"), title: t("h1"), active: s.h1, run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { key: "h2", label: t("h2Short"), title: t("h2"), active: s.h2, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { key: "h3", label: t("h3Short"), title: t("h3"), active: s.h3, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "toolbar",
      role: "toolbar",
      "aria-label": t("formatting"),
      onWheel: (e) => e.currentTarget.scrollLeft += e.deltaY,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-group", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().undo().run(), title: t("undo"), disabled: !s.canUndo, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "undo" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().redo().run(), title: t("redo"), disabled: !s.canRedo, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "redo" }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tb-group", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tb-seg", role: "group", "aria-label": t("blockStyle"), children: blockStyles.map((b) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            className: `tb-seg-btn tb-seg-${b.key} ${b.active ? "active" : ""}`,
            title: b.title,
            "aria-pressed": b.active,
            onMouseDown: (e) => e.preventDefault(),
            onClick: b.run,
            children: b.label
          },
          b.key
        )) }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-group", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().toggleBold().run(), active: s.bold, title: t("bold"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "bold" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().toggleItalic().run(), active: s.italic, title: t("italic"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "italic" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().toggleStrike().run(), active: s.strike, title: t("strike"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "strike" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TextColorControl, { editor })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-group", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().toggleBulletList().run(), active: s.bulletList, title: t("bulletList"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "bulletList" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().toggleOrderedList().run(), active: s.orderedList, title: t("orderedList"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "orderedList" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().toggleBlockquote().run(), active: s.blockquote, title: t("blockquote"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "quote" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().setHorizontalRule().run(), title: t("horizontalRule"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "divider" }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-group", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().toggleCode().run(), active: s.code, title: t("inlineCode"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "inlineCode" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => editor.chain().focus().toggleCodeBlock().run(), active: s.inCodeBlock, title: t("codeBlock"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "codeBlock" }) }),
          s.inCodeBlock && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "select",
            {
              className: "tb-select",
              title: t("codeLanguage"),
              "aria-label": t("codeLanguage"),
              value: s.codeLang,
              onChange: (e) => editor.chain().focus().updateAttributes("codeBlock", { language: e.target.value }).run(),
              children: CODE_LANGUAGES.map((l) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: l.value, children: l.label }, l.value))
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-group", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableInsertControl, { editor, inTable: s.inTable }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ImageInsertControl, { editor }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: () => void editLink(), active: s.link, title: t("link"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "link" }) })
        ] }),
        s.inTable && /* @__PURE__ */ jsxRuntimeExports.jsx(TableTools, { editor }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tb-spacer" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tb-group tb-group-end", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: onFind, title: `${t("find")} (Ctrl+F)`, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "search" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: onToggleVersions, active: versionsOpen, title: `${t("versions")} (Ctrl+Shift+H)`, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "history" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Btn, { onClick: onToggleTheme, active: themeOpen, title: t("theme"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "palette" }) })
        ] })
      ]
    }
  );
}
function TocSidebar({
  items,
  activeId,
  onSelect,
  collapsed,
  onToggle
}) {
  const { t } = useI18n();
  const activeRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeId]);
  const toggleLabel = collapsed ? t("showContents") : t("hideContents");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("nav", { className: "doc-sidebar", "aria-label": t("contents"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "doc-sidebar-head", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "doc-sidebar-title", children: t("contents") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          className: "doc-sidebar-toggle",
          type: "button",
          title: toggleLabel,
          "aria-label": toggleLabel,
          "aria-expanded": !collapsed,
          onClick: onToggle,
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "sidebar" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "doc-toc", hidden: collapsed, children: items.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "doc-toc-hint", children: t("noHeadings") }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { children: items.map((item) => {
      const active = item.id === activeId;
      return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "a",
        {
          ref: active ? activeRef : void 0,
          href: `#${item.id}`,
          draggable: false,
          className: `toc-h${item.level}`,
          "aria-current": active || void 0,
          onClick: (e) => {
            e.preventDefault();
            onSelect(item.id);
          },
          children: item.text || " "
        }
      ) }, item.id);
    }) }) })
  ] });
}
function deriveTocFromDoc(doc) {
  const items = [];
  const seen2 = /* @__PURE__ */ new Map();
  doc.descendants((node) => {
    if (node.type.name !== "heading") return !node.isTextblock;
    const text2 = node.textContent;
    let id = node.attrs?.id ?? "";
    if (!id) {
      const base = slugify(text2);
      const count = seen2.get(base) ?? 0;
      seen2.set(base, count + 1);
      id = count === 0 ? base : `${base}-${count + 1}`;
    }
    items.push({ id, level: node.attrs?.level ?? 1, text: text2 });
  });
  return items;
}
function tocEquals(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].id !== b[i].id || a[i].level !== b[i].level || a[i].text !== b[i].text) return false;
  }
  return true;
}
function deriveToc(doc) {
  const items = [];
  if (!doc) return items;
  const seen2 = /* @__PURE__ */ new Map();
  const visit = (node) => {
    if (node.type === "heading") {
      const text2 = collectText(node);
      let id = node.attrs?.id ?? "";
      if (!id) {
        const base = slugify(text2);
        const count = seen2.get(base) ?? 0;
        seen2.set(base, count + 1);
        id = count === 0 ? base : `${base}-${count + 1}`;
      }
      items.push({ id, level: node.attrs?.level ?? 1, text: text2 });
    }
    node.content?.forEach(visit);
  };
  doc.content?.forEach(visit);
  return items;
}
function withHeadingIds(doc) {
  const seen2 = /* @__PURE__ */ new Map();
  const visit = (node) => {
    if (node.type === "heading") {
      const base = slugify(collectText(node));
      const count = seen2.get(base) ?? 0;
      seen2.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count + 1}`;
      return node.attrs?.id === id ? node : { ...node, attrs: { ...node.attrs, id } };
    }
    if (!node.content) return node;
    const content = node.content.map(visit);
    return content.some((c, i) => c !== node.content[i]) ? { ...node, content } : node;
  };
  return visit(doc);
}
function collectText(node) {
  if (node.type === "text") return node.text ?? "";
  if (!node.content) return "";
  return node.content.map(collectText).join("");
}
const APP_NAME = "DocumentDev";
const PAYLOAD_ELEMENT_ID = "docdev-data";
const FILE_EXTENSION = "html";
const MAX_VERSION = 2;
function readPayload(html) {
  const open = new RegExp(`<script[^>]*id=["']${PAYLOAD_ELEMENT_ID}["'][^>]*>`, "i").exec(html);
  if (!open) return { ok: false, reason: "none" };
  const start = open.index + open[0].length;
  const end = html.indexOf("<\/script>", start);
  if (end < 0) return { ok: false, reason: "corrupt" };
  try {
    const parsed = safeJsonParse(html.slice(start, end));
    if (typeof parsed?.version === "number" && parsed.version > MAX_VERSION) return { ok: false, reason: "newer" };
    if (!parsed?.tiptapDoc || !parsed.version) return { ok: false, reason: "corrupt" };
    if (parsed.version === 1) return { ok: true, doc: parsed };
    return { ok: true, doc: unpackImages(parsed, collectDataImages(html.slice(0, open.index))) };
  } catch {
    return { ok: false, reason: "corrupt" };
  }
}
function safeJsonParse(json2) {
  return JSON.parse(
    json2,
    (key, value) => key === "__proto__" || key === "constructor" || key === "prototype" ? void 0 : value
  );
}
const IMG_REF_PREFIX = "docdev-img:";
const DATA_IMG_RE = /\bsrc="(data:[a-z0-9.+/-]+;base64,[A-Za-z0-9+/=]+)"/gi;
function collectDataImages(html) {
  const seen2 = /* @__PURE__ */ new Set();
  for (const m of html.matchAll(DATA_IMG_RE)) seen2.add(m[1]);
  return [...seen2];
}
function mapImageSrcs(node, fn) {
  const out = { ...node };
  if (node.type === "image" && typeof node.attrs?.src === "string") {
    out.attrs = { ...node.attrs, src: fn(node.attrs.src) };
  }
  if (node.content) out.content = node.content.map((c) => mapImageSrcs(c, fn));
  return out;
}
function packImages(doc, images) {
  const index = images instanceof Map ? images : new Map(images.map((src, i) => [src, i]));
  if (index.size === 0) return doc;
  let used = false;
  const ref = (src) => {
    const i = index.get(src);
    if (i === void 0) return src;
    used = true;
    return IMG_REF_PREFIX + i;
  };
  const tiptapDoc = doc.tiptapDoc && mapImageSrcs(doc.tiptapDoc, ref);
  const logo = doc.theme.logoDataUrl ? ref(doc.theme.logoDataUrl) : doc.theme.logoDataUrl;
  if (!used) return doc;
  return { ...doc, version: 2, theme: { ...doc.theme, logoDataUrl: logo }, tiptapDoc };
}
function unpackImages(doc, images) {
  const resolve = (src) => src.startsWith(IMG_REF_PREFIX) ? images[Number(src.slice(IMG_REF_PREFIX.length))] ?? "" : src;
  const tiptapDoc = doc.tiptapDoc && mapImageSrcs(doc.tiptapDoc, resolve);
  const logo = doc.theme?.logoDataUrl ? resolve(doc.theme.logoDataUrl) : doc.theme?.logoDataUrl;
  return { ...doc, version: 1, theme: { ...doc.theme, logoDataUrl: logo }, tiptapDoc };
}
function encodePayload(doc) {
  return JSON.stringify(doc).replace(/</g, "\\u003c");
}
const defaultTheme = {
  titleText: "",
  logoDataUrl: "",
  topBarColor: "#1f3a5f",
  topBarTextColor: "#ffffff",
  sidebarColor: "#f3f4f6",
  sidebarTextColor: "#374151",
  h1Color: "#2f5f8f",
  h1Bold: true,
  h1Italic: false,
  h2Color: "#2f5f8f",
  h2Bold: true,
  h2Italic: false,
  h3Color: "#2f5f8f",
  h3Bold: true,
  h3Italic: false,
  linkColor: "#2563eb",
  tableBorderColor: "#cbd5e1",
  tableHeaderBackground: "#f1f5f9",
  codeBlockBackground: "#f5f6f8",
  breadcrumbColor: "#f8fafc",
  bodyTextColor: "#1f2937",
  bodyFont: "-apple-system, 'Segoe UI', 'Malgun Gothic', 'Apple SD Gothic Neo', Roboto, sans-serif",
  bodyFontSize: "15px",
  viewMode: "scroll"
};
const FONT_OPTIONS = [
  {
    value: "-apple-system, 'Segoe UI', 'Malgun Gothic', 'Apple SD Gothic Neo', Roboto, sans-serif",
    label: "시스템 기본 / System"
  },
  { value: "'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif", label: "맑은 고딕 / Apple Gothic" },
  { value: "Georgia, 'Times New Roman', serif", label: "Serif" },
  { value: "'Noto Sans KR', sans-serif", label: "Noto Sans KR" }
];
const useDocumentStore = create((set) => ({
  filePath: null,
  title: defaultTheme.titleText,
  lang: typeof window === "undefined" ? "ko" : window.api.initialLang,
  theme: defaultTheme,
  dirty: false,
  setTitle: (title) => set((s) => ({ title, theme: { ...s.theme, titleText: title }, dirty: true })),
  setLang: (lang) => set({ lang }),
  setTheme: (patch) => set((s) => ({ theme: { ...s.theme, ...patch }, dirty: true })),
  resetTheme: () => set((s) => ({ theme: { ...defaultTheme, titleText: s.title }, dirty: true })),
  markDirty: () => set((s) => s.dirty ? s : { dirty: true }),
  markClean: () => set({ dirty: false }),
  setFilePath: (filePath) => set({ filePath }),
  loadDocument: ({ filePath, title, lang, theme }) => set(() => ({
    filePath,
    title,
    lang,
    theme,
    dirty: false
  }))
}));
function tabDocJSON(rec) {
  return rec.state ? rec.state.doc.toJSON() : rec.doc;
}
const useTabsStore = create((set) => ({
  tabs: [],
  activeId: "",
  saving: false,
  setSaving: (saving2) => set({ saving: saving2 }),
  setAll: (tabs, activeId) => set({ tabs, activeId }),
  addTab: (rec) => set((s) => ({ tabs: [...s.tabs, rec], activeId: rec.id })),
  update: (id, patch) => set((s) => ({ tabs: s.tabs.map((t) => t.id === id ? { ...t, ...patch } : t) })),
  setActive: (id) => set({ activeId: id }),
  moveTab: (fromId, toId) => set((s) => {
    const from = s.tabs.findIndex((t) => t.id === fromId);
    const to = s.tabs.findIndex((t) => t.id === toId);
    if (from < 0 || to < 0 || from === to) return {};
    const next = [...s.tabs];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return { tabs: next };
  })
}));
const scriptRel = /* @__PURE__ */ (function detectScriptRel() {
  const relList = typeof document !== "undefined" && document.createElement("link").relList;
  return relList && relList.supports && relList.supports("modulepreload") ? "modulepreload" : "preload";
})();
const assetsURL = function(dep, importerUrl) {
  return new URL(dep, importerUrl).href;
};
const seen = {};
const __vitePreload = function preload(baseModule, deps, importerUrl) {
  let promise = Promise.resolve();
  if (deps && deps.length > 0) {
    let allSettled2 = function(promises) {
      return Promise.all(
        promises.map(
          (p2) => Promise.resolve(p2).then(
            (value) => ({ status: "fulfilled", value }),
            (reason2) => ({ status: "rejected", reason: reason2 })
          )
        )
      );
    };
    const links = document.getElementsByTagName("link");
    const cspNonceMeta = document.querySelector(
      "meta[property=csp-nonce]"
    );
    const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
    promise = allSettled2(
      deps.map((dep) => {
        dep = assetsURL(dep, importerUrl);
        if (dep in seen) return;
        seen[dep] = true;
        const isCss = dep.endsWith(".css");
        const cssSelector = isCss ? '[rel="stylesheet"]' : "";
        const isBaseRelative = !!importerUrl;
        if (isBaseRelative) {
          for (let i = links.length - 1; i >= 0; i--) {
            const link2 = links[i];
            if (link2.href === dep && (!isCss || link2.rel === "stylesheet")) {
              return;
            }
          }
        } else if (document.querySelector(`link[href="${dep}"]${cssSelector}`)) {
          return;
        }
        const link = document.createElement("link");
        link.rel = isCss ? "stylesheet" : scriptRel;
        if (!isCss) {
          link.as = "script";
        }
        link.crossOrigin = "";
        link.href = dep;
        if (cspNonce) {
          link.setAttribute("nonce", cspNonce);
        }
        document.head.appendChild(link);
        if (isCss) {
          return new Promise((res, rej) => {
            link.addEventListener("load", res);
            link.addEventListener(
              "error",
              () => rej(new Error(`Unable to preload CSS for ${dep}`))
            );
          });
        }
      })
    );
  }
  function handlePreloadError(err) {
    const e = new Event("vite:preloadError", {
      cancelable: true
    });
    e.payload = err;
    window.dispatchEvent(e);
    if (!e.defaultPrevented) {
      throw err;
    }
  }
  return promise.then((res) => {
    for (const item of res || []) {
      if (item.status !== "rejected") continue;
      handlePreloadError(item.reason);
    }
    return baseModule().catch(handlePreloadError);
  });
};
function themeToStyle(theme) {
  return {
    "--doc-topbar-bg": theme.topBarColor,
    "--doc-topbar-fg": theme.topBarTextColor,
    "--doc-sidebar-bg": theme.sidebarColor,
    "--doc-sidebar-fg": theme.sidebarTextColor,
    "--doc-h1-color": theme.h1Color,
    "--doc-h1-weight": theme.h1Bold ? "700" : "400",
    "--doc-h1-style": theme.h1Italic ? "italic" : "normal",
    "--doc-h2-color": theme.h2Color,
    "--doc-h2-weight": theme.h2Bold ? "700" : "400",
    "--doc-h2-style": theme.h2Italic ? "italic" : "normal",
    "--doc-h3-color": theme.h3Color,
    "--doc-h3-weight": theme.h3Bold ? "700" : "400",
    "--doc-h3-style": theme.h3Italic ? "italic" : "normal",
    "--doc-link": theme.linkColor,
    "--doc-table-border": theme.tableBorderColor,
    "--doc-table-header-bg": theme.tableHeaderBackground,
    "--doc-code-bg": theme.codeBlockBackground,
    "--doc-breadcrumb-bg": theme.breadcrumbColor,
    "--doc-body-fg": theme.bodyTextColor,
    "--doc-font": theme.bodyFont,
    "--doc-font-size": theme.bodyFontSize
  };
}
function cssSafeTheme(theme) {
  const out = { ...theme };
  for (const [k, v] of Object.entries(out)) {
    if (k === "logoDataUrl" || k === "titleText") continue;
    if (typeof v === "string") out[k] = v.replace(/[;{}<>\\]/g, "");
    else if (typeof v !== "boolean") out[k] = String(v ?? "").replace(/[;{}<>\\]/g, "");
  }
  return out;
}
function themeToCss(rawTheme, selector = ":root") {
  const theme = cssSafeTheme(rawTheme);
  return `${selector} {
  --doc-topbar-bg: ${theme.topBarColor};
  --doc-topbar-fg: ${theme.topBarTextColor};
  --doc-sidebar-bg: ${theme.sidebarColor};
  --doc-sidebar-fg: ${theme.sidebarTextColor};
  --doc-h1-color: ${theme.h1Color};
  --doc-h1-weight: ${theme.h1Bold ? "700" : "400"};
  --doc-h1-style: ${theme.h1Italic ? "italic" : "normal"};
  --doc-h2-color: ${theme.h2Color};
  --doc-h2-weight: ${theme.h2Bold ? "700" : "400"};
  --doc-h2-style: ${theme.h2Italic ? "italic" : "normal"};
  --doc-h3-color: ${theme.h3Color};
  --doc-h3-weight: ${theme.h3Bold ? "700" : "400"};
  --doc-h3-style: ${theme.h3Italic ? "italic" : "normal"};
  --doc-link: ${theme.linkColor};
  --doc-table-border: ${theme.tableBorderColor};
  --doc-table-header-bg: ${theme.tableHeaderBackground};
  --doc-code-bg: ${theme.codeBlockBackground};
  --doc-breadcrumb-bg: ${theme.breadcrumbColor};
  --doc-body-fg: ${theme.bodyTextColor};
  --doc-font: ${theme.bodyFont};
  --doc-font-size: ${theme.bodyFontSize};
}`;
}
for (const [name, fn] of Object.entries(LANGUAGES)) {
  HighlightJS.registerLanguage(name, fn);
}
function unescapeHtml(text2) {
  return text2.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}
function highlightCodeBlocks(html) {
  const re = /<pre>\s*<code class="language-([^"]+)">([\s\S]*?)<\/code>\s*<\/pre>/g;
  return html.replace(re, (_match, lang, escaped) => {
    const code = unescapeHtml(escaped);
    let inner;
    if (lang && lang !== "plaintext" && HighlightJS.getLanguage(lang)) {
      inner = HighlightJS.highlight(code, { language: lang, ignoreIllegals: true }).value;
    } else {
      inner = escaped;
    }
    return `<pre><code class="hljs language-${lang}">${inner}</code></pre>`;
  });
}
function inlineColors(html) {
  return html.replace(/data-color="([^"]+)"/g, (m, c) => `${m} style="color: ${c}"`).replace(/data-background-color="([^"]+)"/g, (m, c) => `${m} style="background-color: ${c}"`);
}
let defaultsCache = null;
function attrDefaults() {
  if (defaultsCache) return defaultsCache;
  const schema = getSchema(buildExtensions({ forExport: true }));
  const map = /* @__PURE__ */ new Map();
  const collect = (name, attrs) => {
    const d = {};
    for (const [k, spec] of Object.entries(attrs ?? {})) {
      if (spec && "default" in spec) d[k] = spec.default;
    }
    map.set(name, d);
  };
  for (const [name, type] of Object.entries(schema.nodes)) collect(name, type.spec.attrs);
  for (const [name, type] of Object.entries(schema.marks)) collect(name, type.spec.attrs);
  defaultsCache = map;
  return map;
}
const same = (a, b) => a === b || a !== null && typeof a === "object" && JSON.stringify(a) === JSON.stringify(b);
function compactAttrs(type, attrs) {
  if (!attrs) return void 0;
  const defaults = type && attrDefaults().get(type) || {};
  const out = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k in defaults && same(v, defaults[k])) continue;
    out[k] = v;
  }
  return Object.keys(out).length > 0 ? out : void 0;
}
function compactDoc(node) {
  const out = { ...node };
  const attrs = compactAttrs(node.type, node.attrs);
  if (attrs) out.attrs = attrs;
  else delete out.attrs;
  if (node.marks) {
    out.marks = node.marks.map((m) => {
      const ma = compactAttrs(m.type, m.attrs);
      const mo = { ...m };
      if (ma) mo.attrs = ma;
      else delete mo.attrs;
      return mo;
    });
  }
  if (node.content) out.content = node.content.map(compactDoc);
  return out;
}
const documentCss = `/*
 * Shared "document look".
 * Consumed BOTH by the live editor preview and by the exported .html (inlined),
 * so what you see in the editor equals the exported file (WYSIWYG).
 * All colors come from CSS variables produced by themeToCss().
 */

.doc-root {
  --doc-topbar-bg: #1f3a5f;
  --doc-topbar-fg: #ffffff;
  --doc-sidebar-bg: #f3f4f6;
  --doc-sidebar-fg: #374151;
  --doc-link: #2563eb;
  --doc-table-border: #cbd5e1;
  --doc-table-header-bg: #f1f5f9;
  --doc-code-bg: #f5f6f8;
  --doc-breadcrumb-bg: #f8fafc;
  --doc-body-fg: #1f2937;
  --doc-font: -apple-system, 'Segoe UI', 'Malgun Gothic', sans-serif;
  --doc-font-size: 15px;
  display: flex;
  flex-direction: column;
  height: 100%;
  color: var(--doc-body-fg);
  font-family: var(--doc-font);
}

/* ---- Top bar ---- */
.doc-topbar {
  background: var(--doc-topbar-bg);
  color: var(--doc-topbar-fg);
  padding: 18px 28px;
  font-size: 22px;
  font-weight: 600;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 12px;
}

.doc-topbar-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Square logo / CI shown left of the title in the top bar. */
.doc-logo-wrap {
  position: relative;
  flex: 0 0 auto;
  display: inline-flex;
}
.doc-logo {
  width: 36px;
  height: 36px;
  object-fit: cover;
  border-radius: 4px;
  display: block;
  background: #fff;
}
.doc-logo-wrap .doc-logo {
  cursor: pointer;
}
.doc-logo-remove {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: #dc2626;
  color: #fff;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 0;
}
.doc-logo-wrap:hover .doc-logo-remove {
  display: inline-flex;
}

/* Contents header: title + collapse button, stays put while the list scrolls. */
.doc-sidebar-head {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 44px;
  padding-left: 8px;
  background: var(--doc-sidebar-bg);
}
.doc-sidebar-title {
  font-size: 13px;
  font-weight: 600;
  opacity: 0.8;
}
.doc-sidebar-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.doc-sidebar-toggle:hover {
  background: rgba(0, 0, 0, 0.08);
}
.doc-toc-hint {
  margin: 4px 8px;
  font-size: 13px;
  line-height: 1.6;
  opacity: 0.8;
  word-break: keep-all;
}
/* Collapsed: a narrow strip with just the button. */
.doc-root.sidebar-collapsed .doc-sidebar {
  flex: 0 0 auto;
  width: auto;
  padding: 0 6px;
  overflow: hidden;
}
.doc-root.sidebar-collapsed .doc-sidebar-head {
  padding: 0;
}
.doc-root.sidebar-collapsed .doc-toc,
.doc-root.sidebar-collapsed .doc-sidebar-title {
  display: none;
}

/* ---- 3-pane layout ---- */
.doc-layout {
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
}

/* Center column: breadcrumb pinned on top, content scrolls below it. */
.doc-main {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

/* "You are here" breadcrumb (updates on scroll; shared by editor and export). */
.doc-breadcrumb {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 4px 20px;
  background: var(--doc-breadcrumb-bg);
  border-bottom: 1px solid var(--doc-table-border);
  font-size: 13px;
  color: #6b7280;
  overflow: hidden;
  white-space: nowrap;
}
.doc-breadcrumb .crumb {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.doc-breadcrumb .crumb a {
  color: #334155;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
}
.doc-breadcrumb .crumb a:hover {
  color: var(--doc-link);
  text-decoration: underline;
}
.doc-breadcrumb .crumb:last-child a {
  color: #111827;
}
.doc-breadcrumb .crumb-sep {
  color: #64748b;
  font-size: 18px;
  font-weight: 700;
  line-height: 1;
}

.doc-sidebar {
  flex: 0 0 260px;
  background: var(--doc-sidebar-bg);
  color: var(--doc-sidebar-fg);
  padding: 0 12px 16px;
  overflow-y: auto;
  scrollbar-width: thin;
  border-right: 1px solid var(--doc-table-border);
}

.doc-sidebar ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.doc-sidebar li {
  margin: 2px 0;
}

.doc-sidebar a {
  display: block;
  padding: 4px 8px;
  color: inherit;
  text-decoration: none;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
}

.doc-sidebar a:hover {
  background: rgba(0, 0, 0, 0.06);
}

.doc-sidebar .toc-h1 {
  font-weight: 600;
  margin-top: 8px;
}
.doc-sidebar .toc-h2 {
  padding-left: 14px;
}
.doc-sidebar .toc-h3 {
  padding-left: 28px;
  font-size: 13px;
}

/* ---- Content ---- */
.doc-content {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 32px 48px 120px;
  /* Korean: break lines between words, not inside them. */
  word-break: keep-all;
  overflow-wrap: break-word;
  font-size: var(--doc-font-size);
  line-height: 1.7;
}

.doc-content h1,
.doc-content h2,
.doc-content h3 {
  line-height: 1.3;
  scroll-margin-top: 16px;
}
.doc-content h1 {
  color: var(--doc-h1-color);
  font-weight: var(--doc-h1-weight);
  font-style: var(--doc-h1-style);
  font-size: 1.9em;
  margin: 0.4em 0 0.5em;
  padding-bottom: 0.3em;
  border-bottom: 1px solid var(--doc-table-border);
}
.doc-content h2 {
  color: var(--doc-h2-color);
  font-weight: var(--doc-h2-weight);
  font-style: var(--doc-h2-style);
  font-size: 1.45em;
  margin: 1.4em 0 0.5em;
}
.doc-content h3 {
  color: var(--doc-h3-color);
  font-weight: var(--doc-h3-weight);
  font-style: var(--doc-h3-style);
  font-size: 1.15em;
  margin: 1.2em 0 0.4em;
}

.doc-content p {
  margin: 0.6em 0;
}

.doc-content a {
  color: var(--doc-link);
}

.doc-content ul,
.doc-content ol {
  padding-left: 1.5em;
  margin: 0.6em 0;
}

.doc-content blockquote {
  border-left: 4px solid var(--doc-table-border);
  margin: 1em 0;
  padding: 0.2em 1em;
  color: #4b5563;
}

.doc-content hr {
  border: none;
  border-top: 1px solid var(--doc-table-border);
  margin: 1.6em 0;
}

/* ---- Inline & block code ---- */
.doc-content code {
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 0.88em;
}
.doc-content :not(pre) > code {
  background: var(--doc-code-bg);
  padding: 2px 5px;
  border-radius: 4px;
  border: 1px solid var(--doc-table-border);
}
.doc-content pre {
  background: var(--doc-code-bg);
  border: 1px solid var(--doc-table-border);
  border-radius: 6px;
  padding: 14px 16px;
  overflow-x: auto;
  margin: 1em 0;
  line-height: 1.5;
}
.doc-content pre code {
  background: none;
  border: none;
  padding: 0;
  color: inherit;
}

/* ---- Tables ---- */
.doc-content table {
  border-collapse: collapse;
  width: 100%;
  margin: 0.5em 0;
  overflow: hidden;
}
/* Editor only: fixed layout so typing in one cell doesn't force the browser to
   re-measure every cell in the table (a major typing-latency win on large,
   table-heavy documents). The exported HTML keeps content-based auto layout. */
.doc-content .ProseMirror table {
  table-layout: fixed;
}
/* Editor only: skip rendering/painting top-level blocks that are scrolled out
   of view. Without this every keystroke repaints the whole document, which made
   long table-heavy docs stutter (measured ~45% lower keystroke latency on the
   sample doc). \`auto\` remembers each block's real size once it has been shown,
   so the scrollbar stays stable. Limited to tables and code blocks (the costly
   parts, already clipped by their own overflow) so image resize handles that
   poke outside their box are never cut off. */
.doc-content .ProseMirror > .tableWrapper,
.doc-content .ProseMirror > pre {
  content-visibility: auto;
  contain-intrinsic-size: auto 240px;
}
.doc-content th,
.doc-content td {
  border: 1px solid var(--doc-table-border);
  padding: 6px 12px;
  text-align: left;
  vertical-align: top;
}
/* Cell content shouldn't add its own paragraph margins (keeps rows compact). */
.doc-content th > p,
.doc-content td > p {
  margin: 0;
}
.doc-content th {
  background: var(--doc-table-header-bg);
  font-weight: 600;
}
.doc-content img {
  max-width: 100%;
  height: auto;
}
/* Image alignment (export-safe: data-align is a plain attribute that survives
   generateHTML; the block image is centered/aligned via auto margins). */
.doc-content img[data-align='left'] {
  display: block;
  margin: 0 auto 0 0;
}
.doc-content img[data-align='center'] {
  display: block;
  margin: 0 auto;
}
.doc-content img[data-align='right'] {
  display: block;
  margin: 0 0 0 auto;
}

/* Image caption (export figure/figcaption and the editor NodeView). */
.doc-content figure.doc-figure {
  margin: 0.6em 0;
  width: -moz-fit-content;
  width: fit-content;
  max-width: 100%;
}
.doc-content figure.doc-figure img {
  display: block;
  max-width: 100%;
  height: auto;
}
.doc-content figure.doc-figure[data-align='center'] {
  margin-left: auto;
  margin-right: auto;
}
.doc-content figure.doc-figure[data-align='right'] {
  margin-left: auto;
  margin-right: 0;
}
.doc-content figure.doc-figure[data-align='left'] {
  margin-left: 0;
  margin-right: auto;
}
.doc-figcaption {
  margin-top: 6px;
  text-align: center;
  font-size: 0.85em;
  line-height: 1.4;
  color: #6b7280;
}

/* Resizable image NodeView (editor only). */
.doc-content .ProseMirror .doc-image-nv {
  margin: 0.6em 0;
}
.doc-content .ProseMirror .doc-image-box {
  position: relative;
  display: block;
  line-height: 0;
  max-width: 100%;
}
.doc-content .ProseMirror .doc-image-box img {
  width: 100%;
  height: auto;
  display: block;
}
.doc-content .ProseMirror .doc-image-box.selected {
  outline: 2px solid var(--doc-link);
  outline-offset: 1px;
}
.doc-content .ProseMirror .doc-image-handle {
  position: absolute;
  width: 10px;
  height: 10px;
  background: #fff;
  border: 2px solid var(--doc-link);
  border-radius: 50%;
  z-index: 3;
}
.doc-content .ProseMirror .handle-nw {
  top: -5px;
  left: -5px;
  cursor: nwse-resize;
}
.doc-content .ProseMirror .handle-ne {
  top: -5px;
  right: -5px;
  cursor: nesw-resize;
}
.doc-content .ProseMirror .handle-sw {
  bottom: -5px;
  left: -5px;
  cursor: nesw-resize;
}
.doc-content .ProseMirror .handle-se {
  bottom: -5px;
  right: -5px;
  cursor: nwse-resize;
}

/* The ProseMirror editable surface should be borderless and fill the content pane. */
.doc-content .ProseMirror {
  outline: none;
  min-height: 100%;
}
.doc-content .ProseMirror:focus {
  outline: none;
}

/* Column-resize handle for editable tables (editor only). */
.doc-content .tableWrapper {
  overflow-x: auto;
}
.doc-content .column-resize-handle {
  position: absolute;
  right: -2px;
  top: 0;
  bottom: -2px;
  width: 4px;
  background: var(--doc-link);
  pointer-events: none;
}
.doc-content .ProseMirror td,
.doc-content .ProseMirror th {
  position: relative;
}
/* Show the cell selection as an overlay so it stays visible even when the
   cell has its own background color (inline bg would hide a background hint). */
.doc-content .ProseMirror .selectedCell::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(37, 99, 235, 0.3);
  pointer-events: none;
  z-index: 2;
}

/* Find & Replace match highlighting (editor only). */
.doc-content .ProseMirror .search-match {
  background: #fde68a;
  border-radius: 2px;
}
.doc-content .ProseMirror .search-match-current {
  background: #f59e0b;
  color: #1f2937;
}

/* Placeholder text for the empty editor. */
.doc-content .ProseMirror p.is-editor-empty:first-child::before {
  content: attr(data-placeholder);
  float: left;
  color: #9ca3af;
  pointer-events: none;
  height: 0;
}

/* ---- Exported page only: sections, view switch, pager ---- */
.doc-viewbar {
  flex: 0 0 auto;
  display: flex;
  align-items: stretch;
  background: var(--doc-breadcrumb-bg);
  border-bottom: 1px solid var(--doc-table-border);
}
.doc-viewbar .doc-breadcrumb {
  flex: 1 1 auto;
  min-width: 0;
  border-bottom: none;
}
.doc-view-toggle {
  flex: 0 0 auto;
  align-self: center;
  margin: 3px 16px 3px 0;
  padding: 3px 10px;
  border: 1px solid var(--doc-table-border);
  border-radius: 5px;
  background: #fff;
  color: #374151;
  font: 12px var(--doc-font);
  cursor: pointer;
}
.doc-view-toggle:hover,
.doc-pager-btn:hover {
  border-color: var(--doc-link);
  color: var(--doc-link);
}
.doc-chunk {
  content-visibility: auto;
  contain-intrinsic-size: auto 500px;
}
/* Containment stops margins collapsing between chunks: keep only the
   heading's own top margin, as in a flat document. */
.doc-chunk > :last-child {
  margin-bottom: 0;
}
.doc-chunk:not(:last-child) {
  margin-bottom: 0.5em;
}
.doc-pager {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 48px;
}
.doc-pager[hidden] {
  display: none;
}
.doc-pager-btn {
  min-width: 0;
  max-width: 48%;
  padding: 10px 16px;
  border: 1px solid var(--doc-table-border);
  border-radius: 8px;
  background: #fff;
  color: inherit;
  font: 14px var(--doc-font);
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.doc-pager-btn small {
  display: block;
  margin-bottom: 2px;
  opacity: 0.65;
}
.doc-pager-next {
  margin-left: auto;
  text-align: right;
}
.doc-sidebar a[aria-current] {
  background: rgba(0, 0, 0, 0.07);
  box-shadow: inset 3px 0 0 var(--doc-link);
}
@media (max-width: 760px) {
  .doc-topbar {
    padding: 12px 16px;
    font-size: 18px;
  }
  .doc-content {
    padding: 20px 16px 80px;
  }
  /* Phones: the contents list slides over the page instead of squeezing it. */
  .doc-root:not(.sidebar-collapsed) .doc-main {
    display: none;
  }
  .doc-root:not(.sidebar-collapsed) .doc-sidebar {
    flex: 1 1 auto;
  }
}

/* ---- Exported page only: contents filter + code copy button ----
   (Created by the exported file's script; the editor never renders them.) */
.doc-toc-filter {
  width: 100%;
  height: 32px;
  margin: 0 0 10px;
  padding: 0 10px;
  border: 1px solid var(--doc-table-border);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.85);
  color: inherit;
  font: inherit;
  font-size: 13px;
}
.doc-toc-filter:focus {
  outline: 2px solid var(--doc-link);
  outline-offset: -1px;
}
.doc-toc-empty {
  margin: 4px 8px;
  font-size: 13px;
  opacity: 0.7;
}
.doc-content pre {
  position: relative;
}
.doc-copy {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 3px 9px;
  border: 1px solid var(--doc-table-border);
  border-radius: 5px;
  background: #fff;
  color: #374151;
  font: 12px var(--doc-font);
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.15s;
}
.doc-content pre:hover .doc-copy,
.doc-copy:focus-visible {
  opacity: 1;
}

/* ---- Print / PDF ----
   The 3-pane screen layout (fixed-height window with its own scroll areas and
   a contents sidebar) would print only the first screenful. For paper: one
   flowing column, title bar on page 1, no sidebar/breadcrumb, colours kept,
   and tables / code / figures kept from splitting awkwardly. Used by the
   app's "Export PDF" / "Print" and by a browser printing the exported file. */
@page {
  size: A4;
  margin: 16mm 14mm 18mm;
}
@media print {
  html,
  body {
    height: auto !important;
    overflow: visible !important;
    background: #fff !important;
  }
  .doc-root,
  .doc-layout,
  .doc-main {
    display: block !important;
    height: auto !important;
    overflow: visible !important;
  }
  .doc-sidebar,
  .doc-breadcrumb,
  .doc-sidebar-toggle,
  .doc-viewbar,
  .doc-pager,
  .doc-copy {
    display: none !important;
  }
  /* Paper gets the whole document, whatever topic is on screen. */
  .doc-section[hidden] {
    display: block !important;
    content-visibility: visible !important;
  }
  .doc-chunk {
    content-visibility: visible !important;
  }
  .doc-root {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  .doc-topbar {
    border-radius: 4px;
    padding: 14px 20px;
    font-size: 20px;
  }
  .doc-content {
    overflow: visible !important;
    padding: 18px 0 0 !important;
  }
  .doc-content h1,
  .doc-content h2,
  .doc-content h3 {
    break-after: avoid;
    page-break-after: avoid;
  }
  .doc-content h1:not(:first-child) {
    margin-top: 1.2em;
  }
  .doc-content tr,
  .doc-content img,
  .doc-content figure,
  .doc-content pre,
  .doc-content blockquote {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .doc-content pre {
    white-space: pre-wrap;
    word-break: break-word;
  }
  .doc-content a {
    text-decoration: none;
  }
  .doc-content table {
    font-size: 0.86em;
  }
}
`;
const viewerJs = `// Runs inside every exported .html (inlined by template.ts). Plain browser
// JavaScript, no dependencies. Without it the page is still a complete,
// readable document; this only adds navigation conveniences and speed.
;(function () {
  'use strict'
  var root = document.querySelector('.doc-root')
  var container = document.querySelector('.doc-content')
  var crumbs = document.getElementById('doc-breadcrumb')
  if (!root || !container || !crumbs) return
  var ko = document.documentElement.lang === 'ko'
  function tr(k, e) { return ko ? k : e }
  function all(sel, el) { return [].slice.call((el || document).querySelectorAll(sel)) }
  function make(tag, cls, text) {
    var el = document.createElement(tag)
    if (cls) el.className = cls
    if (text) el.textContent = text
    if (tag === 'button') el.type = 'button'
    return el
  }

  // ---- Structure -------------------------------------------------------
  // The body is a flat list of blocks. Group it into sections (one per H1)
  // and, inside them, chunks (one per heading). Off-screen chunks are skipped
  // by the browser (content-visibility), so very long documents stay fast.
  var sections = []
  var chunk = null
  function startSection(title) {
    var el = make('section', 'doc-section')
    sections.push({ el: el, title: title })
    startChunk()
  }
  function startChunk() {
    chunk = make('div', 'doc-chunk')
    sections[sections.length - 1].el.appendChild(chunk)
  }
  ;[].slice.call(container.childNodes).forEach(function (node) {
    if (node.tagName === 'H1' || !sections.length) startSection(node.tagName === 'H1' ? node.textContent : '')
    else if (node.tagName === 'H2' || node.tagName === 'H3') startChunk()
    chunk.appendChild(node)
  })
  // Whitespace before the first heading is not a section of its own.
  if (sections.length > 1 && !sections[0].el.textContent.trim() && !sections[0].el.querySelector('img, table, hr')) sections.shift()
  sections.forEach(function (s) { container.appendChild(s.el) })

  var headings = all('h1, h2, h3', container)
  var links = {}
  all('.doc-toc a').forEach(function (a) { links[decode(a.getAttribute('href'))] = a })
  function decode(hash) {
    try { return decodeURIComponent(String(hash || '').slice(1)) } catch (e) { return '' }
  }

  // ---- One topic at a time ----------------------------------------------
  var canSplit = sections.length > 1
  var split = canSplit && root.getAttribute('data-view') === 'sections'
  var current = 0
  var pager = make('nav', 'doc-pager')
  var prev = make('button', 'doc-pager-btn')
  var next = make('button', 'doc-pager-btn doc-pager-next')
  pager.appendChild(prev)
  pager.appendChild(next)
  container.appendChild(pager)
  prev.addEventListener('click', function () { show(current - 1); container.scrollTop = 0 })
  next.addEventListener('click', function () { show(current + 1); container.scrollTop = 0 })

  function show(index) {
    current = Math.max(0, Math.min(sections.length - 1, index))
    sections.forEach(function (s, i) {
      // "until-found": hidden, yet the browser's own find (Ctrl+F) still
      // looks inside and reveals it. Older browsers simply hide it.
      if (split && i !== current) s.el.setAttribute('hidden', 'until-found')
      else s.el.removeAttribute('hidden')
    })
    pager.hidden = !split
    label(prev, tr('이전', 'Previous'), sections[current - 1])
    label(next, tr('다음', 'Next'), sections[current + 1])
    update()
  }
  function label(btn, word, section) {
    btn.style.visibility = section ? '' : 'hidden'
    btn.textContent = ''
    if (!section) return
    btn.appendChild(make('small', '', word))
    btn.appendChild(document.createTextNode(section.title || tr('처음', 'Start')))
  }
  function sectionOf(el) {
    for (var i = 0; i < sections.length; i++) if (sections[i].el.contains(el)) return i
    return -1
  }
  sections.forEach(function (s, i) {
    s.el.addEventListener('beforematch', function () { show(i) })
  })
  /** Make the target of an in-page link visible. */
  function reveal(id) {
    var el = id && document.getElementById(id)
    var i = el ? sectionOf(el) : -1
    if (i >= 0 && split && i !== current) { show(i); container.scrollTop = 0 }
    return i >= 0 ? el : null
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]')
    if (!a) return
    reveal(decode(a.getAttribute('href'))) // then the browser scrolls to it
    if (narrow.matches && a.closest('.doc-toc')) root.classList.add('sidebar-collapsed')
  }, true)
  function followHash() {
    var el = reveal(decode(location.hash))
    if (el) el.scrollIntoView()
  }
  window.addEventListener('hashchange', followHash)

  if (canSplit) {
    var bar = document.querySelector('.doc-viewbar')
    var toggle = make('button', 'doc-view-toggle')
    var relabel = function () {
      toggle.textContent = split ? tr('전체 이어 보기', 'Show as one page') : tr('주제별로 보기', 'Show by topic')
    }
    toggle.addEventListener('click', function () {
      var here = headings[active] || sections[current].el
      split = !split
      relabel()
      show(Math.max(0, sectionOf(here)))
      here.scrollIntoView()
    })
    relabel()
    bar.appendChild(toggle)
  }

  // ---- "You are here" -----------------------------------------------------
  var active = -1
  var marked = null
  function topOf(h) {
    // A heading opens its chunk; measuring the chunk avoids forcing layout of
    // skipped content. (Headings nested in quotes/cells are measured as is.)
    var c = h.parentNode
    return (c.className === 'doc-chunk' ? c : h).getBoundingClientRect().top
  }
  function update() {
    var threshold = container.getBoundingClientRect().top + 90
    var trail = [null, null, null]
    active = -1
    for (var i = 0; i < headings.length; i++) {
      var h = headings[i]
      if (split && !sections[current].el.contains(h)) continue
      if (topOf(h) > threshold) break
      var level = Number(h.tagName.charAt(1))
      trail[level - 1] = h
      for (var k = level; k < 3; k++) trail[k] = null
      active = i
    }
    if (marked) { marked.removeAttribute('aria-current'); marked = null }
    if (active >= 0 && links[headings[active].id]) {
      marked = links[headings[active].id]
      marked.setAttribute('aria-current', 'true')
      if (marked.offsetParent) marked.scrollIntoView({ block: 'nearest' })
    }
    crumbs.textContent = ''
    trail.filter(Boolean).forEach(function (el, idx) {
      if (idx > 0) crumbs.appendChild(make('span', 'crumb-sep', '\\u203A'))
      var span = make('span', 'crumb')
      var a = make('a', '', el.textContent)
      a.href = '#' + el.id
      span.appendChild(a)
      crumbs.appendChild(span)
    })
  }
  var queued = false
  function schedule() {
    if (queued) return
    queued = true
    requestAnimationFrame(function () { queued = false; update() })
  }
  container.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)

  // ---- Contents list ------------------------------------------------------
  var filter = document.getElementById('doc-toc-filter')
  var empty = document.getElementById('doc-toc-empty')
  var items = all('.doc-toc li')
  filter.addEventListener('input', function () {
    var q = filter.value.trim().toLowerCase()
    var shown = 0
    items.forEach(function (li) {
      var hit = !q || li.textContent.toLowerCase().indexOf(q) !== -1
      li.style.display = hit ? '' : 'none'
      if (hit) shown++
    })
    empty.hidden = shown !== 0 || !items.length
  })
  var narrow = window.matchMedia('(max-width: 760px)')
  if (narrow.matches) root.classList.add('sidebar-collapsed')
  document.getElementById('doc-sidebar-toggle').addEventListener('click', function () {
    root.classList.toggle('sidebar-collapsed')
  })

  // ---- Copy button on every code block -----------------------------------
  function legacyCopy(text) {
    var ta = make('textarea')
    ta.value = text
    ta.style.cssText = 'position:fixed;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    try { document.execCommand('copy') } catch (e) { /* nothing else to try */ }
    ta.remove()
  }
  all('pre', container).forEach(function (pre) {
    var btn = make('button', 'doc-copy', tr('복사', 'Copy'))
    btn.addEventListener('click', function () {
      var text = (pre.querySelector('code') || pre).textContent
      function done() {
        btn.textContent = tr('복사됨', 'Copied')
        setTimeout(function () { btn.textContent = tr('복사', 'Copy') }, 1500)
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text); done() })
      } else { legacyCopy(text); done() }
    })
    pre.appendChild(btn)
  })

  show(0)
  if (location.hash) followHash()
})()
`;
const HIGHLIGHT_CSS = githubTheme;
function escapeHtml(text2) {
  return text2.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function renderDocumentHtml(parts) {
  const title = escapeHtml(parts.title || (parts.lang === "ko" ? "제목 없음" : "Untitled"));
  const logo = parts.logoDataUrl ? `<img class="doc-logo" src="${escapeHtml(parts.logoDataUrl)}" alt="logo" />` : "";
  return `<!doctype html>
<html lang="${escapeHtml(parts.lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="generator" content="DocumentDev" />
${parts.docId ? `<meta name="docdev-id" content="${escapeHtml(parts.docId)}" />
` : ""}<title>${title}</title>
<style>
html, body { margin: 0; padding: 0; height: 100%; }
${documentCss}
${HIGHLIGHT_CSS}
${parts.themeCss}
</style>
</head>
<body>
<div class="doc-root" data-view="${parts.viewMode}">
  <header class="doc-topbar">${logo}<span class="doc-topbar-title">${title}</span></header>
  <div class="doc-layout">
    <nav class="doc-sidebar">
      <div class="doc-sidebar-head">
        <span class="doc-sidebar-title">${parts.lang === "ko" ? "목차" : "Contents"}</span>
        <button class="doc-sidebar-toggle" id="doc-sidebar-toggle" type="button" title="${parts.lang === "ko" ? "목차 접기/펼치기" : "Show or hide contents"}" aria-label="${parts.lang === "ko" ? "목차 접기/펼치기" : "Show or hide contents"}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M9.5 4v16"/></svg></button>
      </div>
      <div class="doc-toc">
        <input class="doc-toc-filter" id="doc-toc-filter" type="search" placeholder="${parts.lang === "ko" ? "목차 검색" : "Filter contents"}" aria-label="${parts.lang === "ko" ? "목차 검색" : "Filter contents"}" />
${parts.tocHtml}
        <p class="doc-toc-empty" id="doc-toc-empty" hidden>${parts.lang === "ko" ? "일치하는 항목이 없습니다." : "No matching headings."}</p>
      </div>
    </nav>
    <div class="doc-main">
      <div class="doc-viewbar"><div class="doc-breadcrumb" id="doc-breadcrumb"></div></div>
      <main class="doc-content">
${parts.bodyHtml}
      </main>
    </div>
  </div>
</div>
<script>${viewerJs}<\/script>
<script id="${PAYLOAD_ELEMENT_ID}" type="application/json">${parts.payloadJson}<\/script>
</body>
</html>
`;
}
function buildTocHtml(doc) {
  const items = deriveToc(doc);
  if (items.length === 0) return "      <ul></ul>";
  const lis = items.map(
    (item) => `        <li><a class="toc-h${item.level}" href="#${escapeHtml(item.id)}">${escapeHtml(
      item.text
    )}</a></li>`
  ).join("\n");
  return `      <ul>
${lis}
      </ul>`;
}
function exportHtml(docFile) {
  const doc = withHeadingIds(docFile.tiptapDoc);
  const bodyHtml = inlineColors(
    highlightCodeBlocks(generateHTML(doc, buildExtensions({ forExport: true })))
  );
  const tocHtml = buildTocHtml(doc);
  const themeCss = themeToCss(docFile.theme, ".doc-root");
  const shell2 = renderDocumentHtml({
    title: docFile.title || docFile.theme.titleText,
    lang: docFile.lang,
    logoDataUrl: docFile.theme.logoDataUrl || "",
    themeCss,
    tocHtml,
    bodyHtml,
    payloadJson: PAYLOAD_PLACEHOLDER,
    viewMode: docFile.theme.viewMode === "sections" ? "sections" : "scroll",
    docId: docFile.docId
  });
  const at = shell2.lastIndexOf(PAYLOAD_PLACEHOLDER);
  const compact = { ...docFile, tiptapDoc: compactDoc(doc) };
  const payload = packImages(compact, collectDataImages(shell2.slice(0, at)));
  return shell2.slice(0, at) + encodePayload(payload) + shell2.slice(at + PAYLOAD_PLACEHOLDER.length);
}
const PAYLOAD_PLACEHOLDER = "\0DOCDEV_PAYLOAD\0";
function dict() {
  return useDocumentStore.getState().lang === "ko" ? ko : en;
}
function reason(code) {
  const d = dict();
  switch (code) {
    case "ENOSPC":
      return d.errNoSpace;
    case "EACCES":
    case "EPERM":
    case "EROFS":
      return d.errNoPermission;
    case "EBUSY":
      return d.errBusy;
    case "ENEWER":
      return d.errNewerStore;
    case "ENOENT":
      return d.errNotFound;
    default:
      return d.errUnknown + (code ? ` (${code})` : "");
  }
}
function alertFailure(title, code, hint = "") {
  return showAlert({ title, message: [reason(code), hint].filter(Boolean).join("\n"), ok: dict().ok });
}
function alertException(title, e) {
  window.api.logError(e instanceof Error ? e.stack ?? e.message : String(e));
  return showAlert({ title, message: dict().errUnknown, ok: dict().ok });
}
async function writeDocumentFile(path, html, force = false) {
  const d = dict();
  let res = await window.api.saveFile(path, html, force);
  if (res.conflict) {
    const choice = await askChoice({
      title: d.fileChangedTitle,
      message: d.fileChangedOnDisk,
      buttons: [
        { value: "cancel", label: d.cancel },
        { value: "overwrite", label: d.overwrite, kind: "danger" }
      ]
    });
    if (choice !== "overwrite") return false;
    res = await window.api.saveFile(path, html, true);
  }
  if (res.error) await alertFailure(d.saveFailed, res.error, d.saveFailedHint);
  return !res.canceled;
}
function currentDocFile(editor) {
  const { title, lang, theme } = useDocumentStore.getState();
  return { version: 1, title, lang, theme, tiptapDoc: editor.getJSON() };
}
function safeBaseName(title) {
  const cleaned = title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_").trim().slice(0, 120).replace(/[. ]+$/, "");
  if (!cleaned) return dict().untitled;
  return /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(cleaned) ? `_${cleaned}` : cleaned;
}
const liveName = () => safeBaseName(useDocumentStore.getState().title);
async function exportPdfDocument(editor) {
  try {
    const res = await window.api.exportPdf(`${liveName()}.pdf`, exportHtml(currentDocFile(editor)), useDocumentStore.getState().lang);
    if (res.error) await alertFailure(dict().exportFailed, res.error);
  } catch (e) {
    await alertException(dict().exportFailed, e);
  }
}
async function printCurrentDocument(editor) {
  try {
    await window.api.print(exportHtml(currentDocFile(editor)));
  } catch (e) {
    await alertException(dict().printFailed, e);
  }
}
async function exportWordDocument(editor) {
  try {
    const { exportDocx } = await __vitePreload(async () => {
      const { exportDocx: exportDocx2 } = await import("./exportDocx--GFGqCjk.js");
      return { exportDocx: exportDocx2 };
    }, true ? __vite__mapDeps([0,1,2,3,4]) : void 0, import.meta.url);
    const res = await window.api.saveWord(`${liveName()}.docx`, await exportDocx(currentDocFile(editor)));
    if (res.error) await alertFailure(dict().exportFailed, res.error);
  } catch (e) {
    await alertException(dict().exportFailed, e);
  }
}
let idSeq = 0;
function genId() {
  idSeq += 1;
  return `tab-${Date.now()}-${idSeq}`;
}
function emptyTab() {
  return {
    id: genId(),
    filePath: null,
    docId: null,
    title: defaultTheme.titleText,
    theme: { ...defaultTheme },
    dirty: false,
    doc: null,
    state: null,
    scrollTop: 0
  };
}
const TAB_SWITCH_META = "docdevTabSwitch";
function contentPane() {
  return document.querySelector(".doc-content");
}
function snapshotActive(editor) {
  const ds = useDocumentStore.getState();
  const { activeId } = useTabsStore.getState();
  if (!activeId) return;
  useTabsStore.getState().update(activeId, {
    filePath: ds.filePath,
    title: ds.title,
    theme: ds.theme,
    dirty: ds.dirty,
    state: editor.state,
    scrollTop: contentPane()?.scrollTop ?? 0
  });
}
function parseDoc(editor, json2) {
  try {
    const doc = editor.schema.nodeFromJSON(json2);
    return doc.type === editor.schema.topNodeType ? doc : null;
  } catch (e) {
    window.api.logError(`unreadable document: ${String(e)}`);
    return null;
  }
}
function stateFor(editor, rec) {
  if (rec.state) return rec.state;
  const doc = rec.doc && parseDoc(editor, rec.doc) || editor.schema.topNodeType.createAndFill();
  return EditorState.create({ schema: editor.schema, doc, plugins: editor.state.plugins });
}
function loadRecord(editor, rec) {
  const lang = useDocumentStore.getState().lang;
  useDocumentStore.getState().loadDocument({
    filePath: rec.filePath,
    title: rec.title,
    lang,
    theme: rec.theme
  });
  editor.view.updateState(stateFor(editor, rec));
  editor.view.dispatch(
    editor.state.tr.setMeta("addToHistory", false).setMeta("preventUpdate", true).setMeta(TAB_SWITCH_META, true).setMeta(REFRESH_HEADING_IDS, true)
  );
  if (rec.dirty) useDocumentStore.getState().markDirty();
  const top = rec.scrollTop;
  requestAnimationFrame(() => {
    const pane = contentPane();
    if (pane) pane.scrollTop = top;
  });
}
function initTabs(editor) {
  if (useTabsStore.getState().tabs.length > 0) return;
  const ds = useDocumentStore.getState();
  const rec = {
    id: genId(),
    filePath: ds.filePath,
    docId: null,
    title: ds.title,
    theme: ds.theme,
    dirty: ds.dirty,
    doc: null,
    state: editor.state,
    scrollTop: 0
  };
  useTabsStore.getState().setAll([rec], rec.id);
}
function activateTab(editor, id) {
  if (id === useTabsStore.getState().activeId) return;
  snapshotActive(editor);
  const rec = useTabsStore.getState().tabs.find((t) => t.id === id);
  if (!rec) return;
  useTabsStore.getState().setActive(id);
  loadRecord(editor, rec);
}
function newTab(editor) {
  snapshotActive(editor);
  const rec = emptyTab();
  useTabsStore.getState().addTab(rec);
  loadRecord(editor, rec);
}
async function openTab(editor, given) {
  const res = given ? { canceled: false, path: given.path ?? void 0, contents: given.contents, error: given.error } : await window.api.openFile();
  if (res.canceled) return;
  if (res.error || res.contents === void 0) {
    await alertFailure(dict().openFailed, res.error);
    return;
  }
  const { tabs, activeId } = useTabsStore.getState();
  const livePath = useDocumentStore.getState().filePath;
  const existing = res.path && tabs.find((t) => (t.id === activeId ? livePath : t.filePath) === res.path);
  if (existing) {
    activateTab(editor, existing.id);
    return;
  }
  const read = readPayload(res.contents);
  const d = dict();
  if (!read.ok) {
    const message = { none: d.notDocDevFile, newer: d.newerFile, corrupt: d.corruptFile }[read.reason];
    await showAlert({ title: d.openFailed, message, ok: d.ok });
    return;
  }
  const payload = read.doc;
  if (!parseDoc(editor, payload.tiptapDoc)) {
    await showAlert({ title: d.openFailed, message: d.newerFile, ok: d.ok });
    return;
  }
  const ds = useDocumentStore.getState();
  const reuseActive = !ds.filePath && !ds.dirty && editor.isEmpty;
  const rec = {
    id: reuseActive ? useTabsStore.getState().activeId : genId(),
    filePath: res.path ?? null,
    docId: payload.docId ?? null,
    title: payload.title ?? "",
    theme: { ...defaultTheme, ...payload.theme },
    dirty: false,
    doc: payload.tiptapDoc,
    state: null,
    scrollTop: 0
  };
  if (reuseActive) {
    useTabsStore.getState().update(rec.id, rec);
  } else {
    snapshotActive(editor);
    useTabsStore.getState().addTab(rec);
  }
  loadRecord(editor, rec);
}
async function closeTab(editor, id) {
  const rec = useTabsStore.getState().tabs.find((t) => t.id === id);
  if (!rec) return;
  const isDirty = id === useTabsStore.getState().activeId ? useDocumentStore.getState().dirty : rec.dirty;
  if (isDirty) {
    activateTab(editor, id);
    const d = dict();
    const choice = await askChoice({
      title: d.closeUnsavedTitle.replace("{title}", useDocumentStore.getState().title || d.untitled),
      message: d.closeUnsavedMessage,
      buttons: [
        { value: "save", label: d.save, kind: "primary" },
        { value: "discard", label: d.discard },
        { value: "cancel", label: d.cancel }
      ]
    });
    if (choice === "save") {
      if (!await saveTab(editor, id)) return;
    } else if (choice !== "discard") return;
  }
  const { tabs, activeId } = useTabsStore.getState();
  dropRecovery(id);
  const idx = tabs.findIndex((t) => t.id === id);
  const remaining = tabs.filter((t) => t.id !== id);
  if (remaining.length === 0) {
    const fresh = emptyTab();
    useTabsStore.getState().setAll([fresh], fresh.id);
    loadRecord(editor, fresh);
    return;
  }
  if (id !== activeId) {
    useTabsStore.getState().setAll(remaining, activeId);
    return;
  }
  const next = remaining[Math.min(idx, remaining.length - 1)];
  useTabsStore.getState().setAll(remaining, next.id);
  loadRecord(editor, next);
}
const recoveryWritten = /* @__PURE__ */ new Map();
let lastEditAt = 0;
function noteEdit() {
  lastEditAt = Date.now();
}
function autosaveRecovery(editor, idleMs = 1500) {
  if (Date.now() - lastEditAt < idleMs) return;
  const ds = useDocumentStore.getState();
  const { tabs, activeId } = useTabsStore.getState();
  for (const t of tabs) {
    const isActive = t.id === activeId;
    const dirty = isActive ? ds.dirty : t.dirty;
    const prev = recoveryWritten.get(t.id);
    if (!dirty) {
      if (prev !== "clean") {
        dropRecovery(t.id);
      }
      continue;
    }
    const sig = isActive ? { doc: editor.state.doc, theme: ds.theme, title: ds.title } : { doc: t.state?.doc ?? t.doc, theme: t.theme, title: t.title };
    if (prev && prev !== "clean" && prev.doc === sig.doc && prev.theme === sig.theme && prev.title === sig.title) {
      continue;
    }
    const payload = {
      id: t.id,
      filePath: isActive ? ds.filePath : t.filePath,
      docId: t.docId,
      title: sig.title,
      lang: ds.lang,
      theme: sig.theme,
      tiptapDoc: isActive ? editor.getJSON() : tabDocJSON(t),
      savedAt: Date.now()
    };
    recoveryWritten.set(t.id, sig);
    keepSnapshot(payload).catch(() => {
      if (recoveryWritten.get(t.id) === sig) recoveryWritten.delete(t.id);
    });
  }
}
const keptImages = /* @__PURE__ */ new Map();
async function keepSnapshot(snap) {
  const kept = keptImages.get(snap.id) ?? /* @__PURE__ */ new Map();
  keptImages.set(snap.id, kept);
  const wanted = /* @__PURE__ */ new Set();
  const collect = (n) => {
    const src = n.type === "image" ? n.attrs?.src : void 0;
    if (typeof src === "string" && src.startsWith("data:")) wanted.add(src);
    n.content?.forEach(collect);
  };
  if (snap.tiptapDoc) collect(snap.tiptapDoc);
  if (snap.theme.logoDataUrl) wanted.add(snap.theme.logoDataUrl);
  for (const src of wanted) {
    if (kept.has(src)) continue;
    await window.api.recoveryWriteImage(snap.id, kept.size, src);
    if (keptImages.get(snap.id) !== kept) return;
    kept.set(src, kept.size);
  }
  await window.api.recoveryWrite(snap.id, JSON.stringify(packImages(snap, kept)));
}
function dropRecovery(id) {
  keptImages.delete(id);
  void window.api.recoveryDelete(id);
  recoveryWritten.set(id, "clean");
}
function anyTabDirty() {
  if (useDocumentStore.getState().dirty) return true;
  const { tabs, activeId } = useTabsStore.getState();
  return tabs.some((t) => t.id !== activeId && t.dirty);
}
let saving = Promise.resolve();
function saveTab(editor, id, as = false) {
  const run = saving.then(() => doSave(editor, id, as));
  saving = run.catch(() => {
  });
  return run;
}
async function doSave(editor, id, as) {
  const store = useTabsStore.getState;
  const isActive = () => store().activeId === id;
  const find2 = () => store().tabs.find((t) => t.id === id);
  const first = find2();
  if (!first) return false;
  const d = dict();
  let written;
  let path = isActive() ? useDocumentStore.getState().filePath : first.filePath;
  let docId;
  try {
    const pick = !path || as;
    if (pick) {
      const title = isActive() ? useDocumentStore.getState().title : first.title;
      path = await window.api.pickSavePath(`${safeBaseName(title)}.${FILE_EXTENSION}`);
    }
    if (!path) return false;
    docId = await window.api.claimDocId(path, first.docId);
    const rec = find2();
    if (!rec) return false;
    const ds = useDocumentStore.getState();
    const live = isActive();
    written = live ? { doc: editor.state.doc, title: ds.title, theme: ds.theme } : { doc: rec.state?.doc ?? rec.doc, title: rec.title, theme: rec.theme };
    const html = exportHtml({
      ...live ? currentDocFile(editor) : {
        version: 1,
        title: rec.title,
        lang: ds.lang,
        theme: rec.theme,
        tiptapDoc: tabDocJSON(rec) ?? { type: "doc", content: [{ type: "paragraph" }] }
      },
      docId
    });
    store().setSaving(true);
    const ok = await writeDocumentFile(path, html, pick).finally(() => store().setSaving(false));
    if (!ok) return false;
  } catch (e) {
    window.api.logError(e instanceof Error ? e.stack ?? e.message : String(e));
    await alertFailure(d.saveFailed, void 0, d.saveFailedHint);
    return false;
  }
  let clean;
  if (isActive()) {
    const now = useDocumentStore.getState();
    clean = editor.state.doc === written.doc && now.title === written.title && now.theme === written.theme;
    now.setFilePath(path);
    if (clean) now.markClean();
    store().update(id, { filePath: path, docId, dirty: !clean });
  } else {
    const now = store().tabs.find((t) => t.id === id);
    clean = !!now && (now.state?.doc ?? now.doc) === written.doc && now.title === written.title && now.theme === written.theme;
    store().update(id, { filePath: path, docId, dirty: !clean });
  }
  for (const t of store().tabs) {
    if (t.id !== id && t.filePath === path) store().update(t.id, { filePath: null, dirty: true });
  }
  if (clean) dropRecovery(id);
  return true;
}
async function saveAllTabs(editor) {
  snapshotActive(editor);
  for (const { id } of [...useTabsStore.getState().tabs]) {
    const { tabs, activeId } = useTabsStore.getState();
    const tab = tabs.find((t) => t.id === id);
    if (!tab || !(id === activeId ? useDocumentStore.getState().dirty : tab.dirty)) continue;
    if (!tab.filePath) activateTab(editor, id);
    if (!await saveTab(editor, id)) return false;
  }
  return !anyTabDirty();
}
function replaceContent(editor, file) {
  const doc = parseDoc(editor, file.tiptapDoc);
  if (!doc) return false;
  const ds = useDocumentStore.getState();
  ds.setTitle(file.title ?? "");
  ds.setTheme({ ...defaultTheme, ...file.theme });
  editor.view.dispatch(closeHistory(editor.state.tr).replaceWith(0, editor.state.doc.content.size, doc.content));
  return true;
}
function cycleTab(editor, step) {
  const { tabs, activeId } = useTabsStore.getState();
  const i = tabs.findIndex((t) => t.id === activeId);
  if (tabs.length > 1) activateTab(editor, tabs[(i + step + tabs.length) % tabs.length].id);
}
async function maybeRestoreRecovery(editor) {
  const raw = await window.api.recoveryList();
  if (raw.length === 0) return;
  const d = dict();
  const parsed = raw.map(({ json: json2, images }) => {
    try {
      return unpackImages(safeJsonParse(json2), images);
    } catch {
      return null;
    }
  });
  const docs = parsed.filter((r) => !!r?.id && (!r.tiptapDoc || !!parseDoc(editor, r.tiptapDoc)));
  if (docs.length === 0) return;
  const names = docs.map((r) => `· ${r.title || d.untitled}`).join("\n");
  const choice = await askChoice({
    title: d.recoverTitle,
    message: `${d.recoverMessage}

${names}`,
    buttons: [
      { value: "restore", label: d.recoverRestore, kind: "primary" },
      { value: "discard", label: d.recoverDiscard, kind: "danger" }
    ]
  });
  if (choice === "discard") docs.forEach((r) => dropRecovery(r.id));
  if (choice !== "restore") return;
  const tabs = docs.map((d2) => ({
    id: d2.id,
    filePath: d2.filePath,
    docId: d2.docId ?? null,
    title: d2.title,
    theme: { ...defaultTheme, ...d2.theme },
    dirty: true,
    doc: d2.tiptapDoc,
    state: null,
    scrollTop: 0
  }));
  useTabsStore.getState().setAll(tabs, tabs[0].id);
  loadRecord(editor, tabs[0]);
}
function useToc(editor) {
  const [items, setItems] = reactExports.useState([]);
  const itemsRef = reactExports.useRef([]);
  reactExports.useEffect(() => {
    if (!editor) return;
    let timer;
    const recompute = () => {
      const next = deriveTocFromDoc(editor.state.doc);
      if (tocEquals(next, itemsRef.current)) return;
      itemsRef.current = next;
      setItems(next);
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(recompute, 250);
    };
    const onTransaction = ({ transaction }) => {
      if (transaction.docChanged) schedule();
      else if (transaction.getMeta(TAB_SWITCH_META)) recompute();
    };
    recompute();
    editor.on("transaction", onTransaction);
    return () => {
      clearTimeout(timer);
      editor.off("transaction", onTransaction);
    };
  }, [editor]);
  return items;
}
function HeadingStyleRow({
  label,
  color,
  bold,
  italic,
  onColor,
  onBold,
  onItalic
}) {
  const { t } = useI18n();
  const [open, setOpen] = reactExports.useState(false);
  const ref = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "color-field", ref, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "theme-row", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: label }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "theme-heading-controls", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            className: "color-current",
            style: { background: color },
            title: color,
            onClick: () => setOpen((o) => !o)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            className: `theme-style-btn ${bold ? "active" : ""}`,
            title: t("bold"),
            onClick: onBold,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx("b", { children: "B" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            className: `theme-style-btn ${italic ? "active" : ""}`,
            title: t("italic"),
            onClick: onItalic,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx("i", { children: "I" })
          }
        )
      ] })
    ] }),
    open && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "color-palette", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "color-grid", children: PRESET_COLORS.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          className: `color-swatch ${c.toLowerCase() === color.toLowerCase() ? "active" : ""}`,
          style: { background: c },
          title: c,
          onClick: () => {
            onColor(c);
            setOpen(false);
          }
        },
        c
      )) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "color-custom", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("customColor") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "color", value: color, onChange: (e) => onColor(e.target.value) })
      ] })
    ] })
  ] });
}
function ThemePanel({ onClose }) {
  const { t } = useI18n();
  const theme = useDocumentStore((s) => s.theme);
  const setTheme = useDocumentStore((s) => s.setTheme);
  const resetTheme = useDocumentStore((s) => s.resetTheme);
  const pickLogo = async () => {
    const res = await window.api.openImage();
    if (!res.canceled && res.dataUri) {
      setTheme({ logoDataUrl: await downscaleDataUri(res.dataUri, MAX_LOGO_WIDTH) });
    }
  };
  const headings = [
    { label: t("h1Short"), c: "h1Color", b: "h1Bold", i: "h1Italic" },
    { label: t("h2Short"), c: "h2Color", b: "h2Bold", i: "h2Italic" },
    { label: t("h3Short"), c: "h3Color", b: "h3Bold", i: "h3Italic" }
  ];
  const color = (key) => /* @__PURE__ */ jsxRuntimeExports.jsx(
    ColorField,
    {
      label: t(key),
      value: theme[key],
      onChange: (c) => setTheme({ [key]: c })
    },
    key
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("aside", { className: "theme-panel", "aria-label": t("theme"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "theme-panel-head", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { children: t("theme") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "theme-close", onClick: onClose, title: t("closePanel"), "aria-label": t("closePanel"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "close", size: 16 }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "theme-panel-body", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "theme-section", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: t("themeTopbar") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "theme-row theme-logo-row", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("topbarLogo") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "theme-logo-controls", children: theme.logoDataUrl ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("img", { className: "theme-logo-preview", src: theme.logoDataUrl, alt: "" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => void pickLogo(), children: t("changeLogo") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => setTheme({ logoDataUrl: "" }), children: t("removeLogo") })
          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => void pickLogo(), children: t("addLogo") }) })
        ] }),
        color("topBarColor"),
        color("topBarTextColor")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "theme-section", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: t("themeSidebar") }),
        color("sidebarColor"),
        color("sidebarTextColor"),
        color("breadcrumbColor")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "theme-section", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: t("themeHeadings") }),
        headings.map((h2) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          HeadingStyleRow,
          {
            label: h2.label,
            color: theme[h2.c],
            bold: theme[h2.b],
            italic: theme[h2.i],
            onColor: (c) => setTheme({ [h2.c]: c }),
            onBold: () => setTheme({ [h2.b]: !theme[h2.b] }),
            onItalic: () => setTheme({ [h2.i]: !theme[h2.i] })
          },
          h2.c
        ))
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "theme-section", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: t("themeBody") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "theme-row", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("bodyFont") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("select", { value: theme.bodyFont, onChange: (e) => setTheme({ bodyFont: e.target.value }), children: FONT_OPTIONS.map((f) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: f.value, children: f.label }, f.label)) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "theme-row", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("bodyFontSize") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("select", { value: theme.bodyFontSize, onChange: (e) => setTheme({ bodyFontSize: e.target.value }), children: ["10pt", "11pt", "12pt", "13px", "14px", "15px", "16px", "17px", "18px"].map((sz) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: sz, children: sz }, sz)) })
        ] }),
        color("bodyTextColor"),
        color("linkColor")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "theme-section", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: t("themeTablesCode") }),
        color("tableBorderColor"),
        color("tableHeaderBackground"),
        color("codeBlockBackground")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "theme-section", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: t("themeReading") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "theme-row", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("viewMode") }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "select",
            {
              value: theme.viewMode,
              onChange: (e) => setTheme({ viewMode: e.target.value }),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "scroll", children: t("viewModeScroll") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "sections", children: t("viewModeSections") })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "theme-hint", children: t("viewModeHint") })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("footer", { className: "theme-panel-foot", children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "theme-reset", onClick: resetTheme, children: t("resetTheme") }) })
  ] });
}
const THEME_COLORS = [
  "#FFFFFF",
  "#000000",
  "#E7E6E6",
  "#44546A",
  "#4472C4",
  "#ED7D31",
  "#A5A5A5",
  "#FFC000",
  "#5B9BD5",
  "#70AD47"
];
const THEME_VARIATION_STEPS = [0.8, 0.6, 0.4, -0.25, -0.5];
const STANDARD_COLORS = [
  "#C00000",
  "#FF0000",
  "#FFC000",
  "#FFFF00",
  "#92D050",
  "#00B050",
  "#00B0F0",
  "#0070C0",
  "#002060",
  "#7030A0"
];
function hexToRgb(hex) {
  const h2 = hex.replace("#", "");
  return {
    r: parseInt(h2.slice(0, 2), 16),
    g: parseInt(h2.slice(2, 4), 16),
    b: parseInt(h2.slice(4, 6), 16)
  };
}
function toHex(n) {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
}
function shade(hex, t) {
  const { r, g, b } = hexToRgb(hex);
  const target = t >= 0 ? 255 : 0;
  const amt = Math.abs(t);
  const mix = (c) => c + (target - c) * amt;
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}
const RECENT_KEY = "docdev.recentColors";
function loadRecentColors() {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(v) ? v.slice(0, 10) : [];
  } catch {
    return [];
  }
}
function pushRecentColor(color) {
  const cur = loadRecentColors().filter((c) => c.toLowerCase() !== color.toLowerCase());
  const next = [color, ...cur].slice(0, 10);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
  }
}
const SVG = {
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};
const Bucket = () => /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { ...SVG, children: [
  /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3 7 8 2l5 5-5 5z" }),
  /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M13 11c1 1.3 1.5 2.2 1.5 2.8a1.5 1.5 0 0 1-3 0c0-.6.5-1.5 1.5-2.8z" })
] });
const NoFill = () => /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { ...SVG, children: [
  /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "8", cy: "8", r: "6.2" }),
  /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m3.8 3.8 8.4 8.4" })
] });
const Caret = () => /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { width: "8", height: "8", viewBox: "0 0 8 8", "aria-hidden": true, children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M1 2.5 4 5.5 7 2.5", fill: "none", stroke: "currentColor", strokeWidth: "1.2", strokeLinecap: "round", strokeLinejoin: "round" }) });
function ColorPalette({
  noneLabel,
  noneIcon,
  onPick,
  onNone
}) {
  const { t } = useI18n();
  const recents = loadRecentColors();
  const Swatch = ({ color }) => /* @__PURE__ */ jsxRuntimeExports.jsx(
    "button",
    {
      type: "button",
      className: "ctx-swatch",
      style: { background: color },
      title: color,
      onClick: () => onPick(color)
    }
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ctx-palette", onMouseDown: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-pal-section", children: t("themeColors") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-pal-row", children: THEME_COLORS.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx(Swatch, { color: c }, c)) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-pal-variations", children: THEME_VARIATION_STEPS.map((step) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-pal-row", children: THEME_COLORS.map((c) => {
      const v = shade(c, step);
      return /* @__PURE__ */ jsxRuntimeExports.jsx(Swatch, { color: v }, c + step);
    }) }, step)) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-pal-section", children: t("standardColors") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-pal-row", children: STANDARD_COLORS.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx(Swatch, { color: c }, c)) }),
    recents.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-pal-section", children: t("recentColors") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-pal-row", children: recents.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx(Swatch, { color: c }, c)) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-divider" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", className: "ctx-action subtle", onClick: onNone, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: noneIcon }),
      noneLabel
    ] })
  ] });
}
function TableContextMenu({ editor }) {
  const { t } = useI18n();
  const [menu, setMenu] = reactExports.useState(null);
  const [palette, setPalette] = reactExports.useState(null);
  reactExports.useEffect(() => {
    const dom = editor.view.dom;
    const onContext = (e) => {
      const coords = editor.view.posAtCoords({ left: e.clientX, top: e.clientY });
      if (!coords) return;
      const $pos = editor.state.doc.resolve(coords.pos);
      let inTable = false;
      for (let d = $pos.depth; d > 0; d--) {
        if ($pos.node(d).type.name === "table") {
          inTable = true;
          break;
        }
      }
      if (!inTable) return;
      e.preventDefault();
      const sel = editor.state.selection;
      const insideCellSelection = sel instanceof CellSelection && coords.pos >= sel.from && coords.pos <= sel.to;
      if (!insideCellSelection) editor.commands.setTextSelection(coords.pos);
      setPalette(null);
      setMenu({ x: e.clientX, y: e.clientY });
    };
    dom.addEventListener("contextmenu", onContext);
    return () => dom.removeEventListener("contextmenu", onContext);
  }, [editor]);
  reactExports.useEffect(() => {
    if (!menu) return;
    const close = () => {
      setMenu(null);
      setPalette(null);
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menu]);
  const boxRef = reactExports.useRef(null);
  const [at, setAt] = reactExports.useState({});
  reactExports.useLayoutEffect(() => {
    const box = boxRef.current;
    if (!menu || !box) return;
    const left = Math.max(8, Math.min(menu.x, window.innerWidth - box.offsetWidth - 8));
    const top = Math.max(8, Math.min(menu.y, window.innerHeight - box.offsetHeight - 8));
    setAt({ left, top });
  }, [menu]);
  if (!menu) return null;
  const run = (fn) => {
    fn();
    setMenu(null);
    setPalette(null);
  };
  const applyFill = (color) => run(() => {
    editor.chain().focus().setCellAttribute("backgroundColor", color).run();
    if (color) pushRecentColor(color);
  });
  const applyText = (color) => run(() => {
    const chain = editor.chain().focus();
    if (color) {
      chain.setColor(color).run();
      pushRecentColor(color);
    } else {
      chain.unsetColor().run();
    }
  });
  const cellAttrs = editor.isActive("tableHeader") ? editor.getAttributes("tableHeader") : editor.getAttributes("tableCell");
  const currentFill = cellAttrs.backgroundColor || "";
  const currentText = editor.getAttributes("textStyle").color || "#000000";
  const paletteOnLeft = Number(at.left ?? 0) + 220 + 256 > window.innerWidth;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      ref: boxRef,
      className: `ctx-menu ${paletteOnLeft ? "palette-left" : ""}`,
      style: at,
      onMouseDown: (e) => e.stopPropagation(),
      onContextMenu: (e) => e.preventDefault(),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ctx-toolbar", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              className: `ctx-tool ${palette === "fill" ? "open" : ""}`,
              onClick: () => setPalette((p2) => p2 === "fill" ? null : "fill"),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ctx-tool-ico", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Bucket, {}),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: "ctx-tool-bar",
                      style: currentFill ? { background: currentFill } : { background: "transparent" }
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ctx-tool-label", children: [
                  t("fill"),
                  " ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Caret, {})
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              className: `ctx-tool ${palette === "text" ? "open" : ""}`,
              onClick: () => setPalette((p2) => p2 === "text" ? null : "text"),
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ctx-tool-ico", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-tool-A", children: "A" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-tool-bar", style: { background: currentText } })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ctx-tool-label", children: [
                  t("fontColor"),
                  " ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Caret, {})
                ] })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-divider" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: "ctx-action", onClick: () => run(() => autoFitTable(editor, t("numberColumnHeader"))), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AutoFitTable, {}) }),
          t("autoFitTable")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: "ctx-action", onClick: () => run(() => editor.chain().focus().addRowBefore().run()), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertRowAbove, {}) }),
          t("addRowBefore")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: "ctx-action", onClick: () => run(() => editor.chain().focus().addRowAfter().run()), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertRowBelow, {}) }),
          t("addRowAfter")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: "ctx-action", onClick: () => run(() => editor.chain().focus().addColumnBefore().run()), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertColLeft, {}) }),
          t("addColBefore")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: "ctx-action", onClick: () => run(() => editor.chain().focus().addColumnAfter().run()), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: /* @__PURE__ */ jsxRuntimeExports.jsx(InsertColRight, {}) }),
          t("addColAfter")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-divider" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            className: "ctx-action",
            disabled: !editor.can().mergeCells(),
            title: editor.can().mergeCells() ? void 0 : t("mergeCellsHint"),
            onClick: () => run(() => editor.chain().focus().mergeCells().run()),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: /* @__PURE__ */ jsxRuntimeExports.jsx(MergeCells, {}) }),
              t("mergeCells")
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            className: "ctx-action",
            disabled: !editor.can().splitCell(),
            onClick: () => run(() => editor.chain().focus().splitCell().run()),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SplitCell, {}) }),
              t("splitCell")
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ctx-divider" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: "ctx-action", onClick: () => run(() => editor.chain().focus().deleteRow().run()), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: /* @__PURE__ */ jsxRuntimeExports.jsx(DeleteRow, {}) }),
          t("deleteRow")
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: "ctx-action", onClick: () => run(() => editor.chain().focus().deleteColumn().run()), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ctx-ico", children: /* @__PURE__ */ jsxRuntimeExports.jsx(DeleteColumn, {}) }),
          t("deleteCol")
        ] }),
        palette === "fill" && /* @__PURE__ */ jsxRuntimeExports.jsx(
          ColorPalette,
          {
            noneLabel: t("noFill"),
            noneIcon: /* @__PURE__ */ jsxRuntimeExports.jsx(NoFill, {}),
            onPick: (c) => applyFill(c),
            onNone: () => applyFill(null)
          }
        ),
        palette === "text" && /* @__PURE__ */ jsxRuntimeExports.jsx(
          ColorPalette,
          {
            noneLabel: t("removeColor"),
            noneIcon: /* @__PURE__ */ jsxRuntimeExports.jsx(NoFill, {}),
            onPick: (c) => applyText(c),
            onNone: () => applyText(null)
          }
        )
      ]
    }
  );
}
function ImageMenu({ editor }) {
  const { t } = useI18n();
  const [pos, setPos] = reactExports.useState(null);
  const [confirmDelete, setConfirmDelete] = reactExports.useState(false);
  reactExports.useEffect(() => {
    const update = () => {
      if (!editor.isActive("image")) {
        setPos(null);
        setConfirmDelete(false);
        return;
      }
      const coords = editor.view.coordsAtPos(editor.state.selection.from);
      setPos({ top: coords.top, left: coords.left });
    };
    update();
    editor.on("selectionUpdate", update);
    editor.on("transaction", update);
    return () => {
      editor.off("selectionUpdate", update);
      editor.off("transaction", update);
    };
  }, [editor]);
  const deselect = () => {
    editor.chain().focus().setTextSelection(editor.state.selection.to).run();
  };
  const deleteImage = () => {
    setConfirmDelete(false);
    editor.chain().focus().deleteSelection().run();
  };
  reactExports.useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (confirmDelete) {
        e.preventDefault();
        setConfirmDelete(false);
      } else if (editor.isActive("image")) {
        e.preventDefault();
        deselect();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, confirmDelete]);
  if (!pos) return null;
  const attrs = editor.getAttributes("image");
  const align2 = attrs.align ?? null;
  const setAlign = (value) => {
    editor.chain().focus().updateAttributes("image", { align: align2 === value ? null : value }).run();
  };
  const setWidth = (w) => {
    editor.chain().updateAttributes("image", { width: w }).run();
  };
  const presetWidth = (frac) => {
    const cw = editor.view.dom.clientWidth || 600;
    setWidth(Math.round(cw * frac));
  };
  const style = {
    top: Math.max(8, pos.top - 46),
    left: Math.min(pos.left, window.innerWidth - 600)
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "image-menu", style, onMouseDown: (e) => e.preventDefault(), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: `im-btn ${align2 === "left" ? "active" : ""}`, title: t("alignLeft"), "aria-label": t("alignLeft"), onClick: () => setAlign("left"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "alignLeft", size: 16 }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: `im-btn ${align2 === "center" ? "active" : ""}`, title: t("alignCenter"), "aria-label": t("alignCenter"), onClick: () => setAlign("center"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "alignCenter", size: 16 }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: `im-btn ${align2 === "right" ? "active" : ""}`, title: t("alignRight"), "aria-label": t("alignRight"), onClick: () => setAlign("right"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "alignRight", size: 16 }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "im-sep" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "im-btn", onClick: () => presetWidth(0.25), children: "25%" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "im-btn", onClick: () => presetWidth(0.5), children: "50%" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "im-btn", onClick: () => presetWidth(1), children: "100%" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          className: "im-width",
          type: "number",
          min: 40,
          title: t("imageWidth"),
          value: attrs.width ?? "",
          onMouseDown: (e) => e.stopPropagation(),
          onChange: (e) => setWidth(e.target.value ? parseInt(e.target.value, 10) : null)
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "im-sep" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          className: "im-alt",
          type: "text",
          placeholder: t("imageAltText"),
          title: t("imageAltText"),
          value: attrs.alt ?? "",
          onMouseDown: (e) => e.stopPropagation(),
          onChange: (e) => editor.chain().updateAttributes("image", { alt: e.target.value }).run()
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          className: "im-alt",
          type: "text",
          placeholder: t("imageCaption"),
          title: t("imageCaption"),
          value: attrs.caption ?? "",
          onMouseDown: (e) => e.stopPropagation(),
          onChange: (e) => editor.chain().updateAttributes("image", { caption: e.target.value }).run()
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "im-sep" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: "im-btn im-confirm", onClick: deselect, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "check", size: 15 }),
        t("imageConfirm")
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: "im-btn im-delete", onClick: () => setConfirmDelete(true), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "trash", size: 15 }),
        t("imageDelete")
      ] })
    ] }),
    confirmDelete && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "modal-overlay", onMouseDown: () => setConfirmDelete(false), children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "modal", onMouseDown: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "modal-title", children: t("deleteImageQuestion") }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "modal-actions", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "modal-btn", onClick: () => setConfirmDelete(false), children: t("cancel") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "modal-btn modal-btn-danger", onClick: deleteImage, children: t("imageDelete") })
      ] })
    ] }) })
  ] });
}
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function FindReplaceBar({
  editor,
  onClose
}) {
  const { t } = useI18n();
  const [find2, setFind] = reactExports.useState("");
  const [replace, setReplace] = reactExports.useState("");
  const [caseSensitive, setCaseSensitive] = reactExports.useState(false);
  const [info, setInfo] = reactExports.useState({ total: 0, current: 0 });
  const findRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    const { from, to } = editor.state.selection;
    const selected = from !== to ? editor.state.doc.textBetween(from, to) : "";
    if (selected) {
      setFind(selected);
      editor.commands.setSearchTerm(selected);
    }
    findRef.current?.focus();
    findRef.current?.select();
    return () => {
      editor.commands.clearSearch();
    };
  }, []);
  const findRef2 = reactExports.useRef(find2);
  findRef2.current = find2;
  const caseRef = reactExports.useRef(caseSensitive);
  caseRef.current = caseSensitive;
  reactExports.useEffect(() => {
    const update = ({ transaction } = {}) => {
      if (transaction?.getMeta(TAB_SWITCH_META)) {
        editor.commands.setSearchCaseSensitive(caseRef.current);
        editor.commands.setSearchTerm(findRef2.current);
        return;
      }
      const s = getSearchState(editor.state);
      setInfo({ total: s.matches.length, current: s.matches.length ? s.current + 1 : 0 });
    };
    update();
    editor.on("transaction", update);
    return () => {
      editor.off("transaction", update);
    };
  }, [editor]);
  const scrollToCurrent = () => {
    requestAnimationFrame(() => {
      editor.view.dom.querySelector(".search-match-current")?.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    });
  };
  const goNext = () => {
    editor.commands.findNext();
    scrollToCurrent();
  };
  const goPrev = () => {
    editor.commands.findPrevious();
    scrollToCurrent();
  };
  const onFindChange = (value) => {
    setFind(value);
    editor.commands.setSearchTerm(value);
    scrollToCurrent();
  };
  const toggleCase = () => {
    const next = !caseSensitive;
    setCaseSensitive(next);
    editor.commands.setSearchCaseSensitive(next);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "find-bar", onKeyDown: (e) => e.key === "Escape" && onClose(), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "find-row", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          ref: findRef,
          "aria-label": t("findPlaceholder"),
          className: "find-input",
          placeholder: t("findPlaceholder"),
          value: find2,
          onChange: (e) => onFindChange(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (e.shiftKey) goPrev();
              else goNext();
            }
          }
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "find-count", children: info.total > 0 ? `${info.current} / ${info.total}` : t("noMatches") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "find-btn", title: `${t("prevMatch")} (Shift+Enter)`, "aria-label": t("prevMatch"), onClick: goPrev, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "chevronUp", size: 16 }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "find-btn", title: `${t("nextMatch")} (Enter)`, "aria-label": t("nextMatch"), onClick: goNext, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "chevronDown", size: 16 }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          className: `find-btn ${caseSensitive ? "active" : ""}`,
          title: t("matchCase"),
          "aria-label": t("matchCase"),
          "aria-pressed": caseSensitive,
          onClick: toggleCase,
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "matchCase", size: 18 })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "find-btn", title: `${t("closeFind")} (Esc)`, "aria-label": t("closeFind"), onClick: onClose, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "close", size: 16 }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "find-row", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          className: "find-input",
          "aria-label": t("replacePlaceholder"),
          placeholder: t("replacePlaceholder"),
          value: replace,
          onChange: (e) => setReplace(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              editor.commands.replaceCurrent(replace);
            }
          }
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "find-btn find-btn-wide", onClick: () => editor.commands.replaceCurrent(replace), children: t("replaceOne") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "find-btn find-btn-wide", onClick: () => editor.commands.replaceAll(replace), children: t("replaceAll") })
    ] })
  ] });
}
function TabBar({
  onSelect,
  onClose,
  onNew
}) {
  const { t } = useI18n();
  const tabs = useTabsStore((s) => s.tabs);
  const activeId = useTabsStore((s) => s.activeId);
  const moveTab = useTabsStore((s) => s.moveTab);
  const liveTitle = useDocumentStore((s) => s.title);
  const liveDirty = useDocumentStore((s) => s.dirty);
  const dragId = reactExports.useRef(null);
  const [dropTarget, setDropTarget] = reactExports.useState(null);
  if (tabs.length <= 1) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tab-bar", role: "tablist", children: [
    tabs.map((tab) => {
      const isActive = tab.id === activeId;
      const title = (isActive ? liveTitle : tab.title) || t("untitled");
      const dirty = isActive ? liveDirty : tab.dirty;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          role: "tab",
          "aria-selected": isActive,
          className: `tab ${isActive ? "active" : ""} ${dropTarget === tab.id ? "drop-target" : ""}`,
          title,
          draggable: true,
          onDragStart: () => dragId.current = tab.id,
          onDragOver: (e) => {
            e.preventDefault();
            if (dragId.current && dragId.current !== tab.id) setDropTarget(tab.id);
          },
          onDragLeave: () => setDropTarget((d) => d === tab.id ? null : d),
          onDrop: (e) => {
            e.preventDefault();
            if (dragId.current && dragId.current !== tab.id) moveTab(dragId.current, tab.id);
            dragId.current = null;
            setDropTarget(null);
          },
          onDragEnd: () => {
            dragId.current = null;
            setDropTarget(null);
          },
          onMouseDown: (e) => {
            if (e.button === 1) {
              e.preventDefault();
              onClose(tab.id);
            } else if (e.button === 0) {
              onSelect(tab.id);
            }
          },
          children: [
            dirty && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tab-dot", children: "•" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tab-title", children: title }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                className: "tab-close",
                title: t("closeTab"),
                "aria-label": t("closeTab"),
                onMouseDown: (e) => e.stopPropagation(),
                onClick: (e) => {
                  e.stopPropagation();
                  onClose(tab.id);
                },
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "close", size: 14 })
              }
            )
          ]
        },
        tab.id
      );
    }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "tab-new", title: t("newTab"), "aria-label": t("newTab"), onClick: onNew, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "plus", size: 16 }) })
  ] });
}
function UpdateBar() {
  const { t } = useI18n();
  const [s, setState] = reactExports.useState({ phase: "idle" });
  const [notes, setNotes] = reactExports.useState(false);
  reactExports.useEffect(() => {
    void window.api.updateGet().then(setState);
    return window.api.onUpdateState(setState);
  }, []);
  reactExports.useEffect(() => setNotes(false), [s.phase, s.version]);
  if (s.phase === "idle") return null;
  const act = window.api.updateAct;
  const text2 = {
    checking: t("updateChecking"),
    none: t("updateNone"),
    available: t("updateAvailable"),
    downloading: t("updateDownloading"),
    ready: t("updateReady"),
    error: t("updateError")
  }[s.phase].replace("{version}", s.version ?? "").replace("{percent}", String(s.percent ?? 0));
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "update-bar", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "update-row", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { role: "status", children: text2 }),
      s.notes && (s.phase === "available" || s.phase === "ready") && /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "update-link", "aria-expanded": notes, onClick: () => setNotes((v) => !v), children: t("updateNotes") }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "update-actions", children: [
        s.phase === "available" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "update-link", onClick: () => act("skip"), children: t("updateSkip") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn", onClick: () => act("dismiss"), children: t("updateLater") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn modal-btn-primary", onClick: () => act(s.manual ? "page" : "download"), children: t(s.manual ? "updatePage" : "updateNow") })
        ] }),
        s.phase === "ready" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn", onClick: () => act("dismiss"), children: t("updateOnExit") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn modal-btn-primary", onClick: () => act("restart"), children: t("updateRestart") })
        ] }),
        s.phase === "error" && /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn", onClick: () => act("page"), children: t("updatePage") }),
        (s.phase === "none" || s.phase === "error") && /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn modal-btn-primary", onClick: () => act("dismiss"), children: t("ok") })
      ] })
    ] }),
    s.phase === "downloading" && /* @__PURE__ */ jsxRuntimeExports.jsx("progress", { max: 100, value: s.percent ?? 0, "aria-label": text2 }),
    notes && /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "update-notes", children: s.notes })
  ] });
}
function lcs(a, b) {
  const out = [];
  align(a, b, 0, a.length, 0, b.length, out);
  return out;
}
const MAX_CELLS = 4e6;
function align(a, b, a0, a1, b0, b1, out) {
  while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) out.push([a0++, b0++]);
  const tail = [];
  while (a0 < a1 && b0 < b1 && a[a1 - 1] === b[b1 - 1]) tail.push([--a1, --b1]);
  const n = a1 - a0;
  const m = b1 - b0;
  if (n && m) {
    if (n * m <= MAX_CELLS) {
      const w = m + 1;
      const len = new Uint32Array((n + 1) * w);
      for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
          len[i * w + j] = a[a0 + i] === b[b0 + j] ? len[(i + 1) * w + j + 1] + 1 : Math.max(len[(i + 1) * w + j], len[i * w + j + 1]);
        }
      }
      for (let i = 0, j = 0; i < n && j < m; ) {
        if (a[a0 + i] === b[b0 + j]) out.push([a0 + i++, b0 + j++]);
        else if (len[(i + 1) * w + j] >= len[i * w + j + 1]) i++;
        else j++;
      }
    } else {
      let i = a0;
      let j = b0;
      for (const [x, y] of uniqueAnchors(a, b, a0, a1, b0, b1)) {
        align(a, b, i, x, j, y, out);
        out.push([x, y]);
        i = x + 1;
        j = y + 1;
      }
      if (i > a0) align(a, b, i, a1, j, b1, out);
    }
  }
  out.push(...tail.reverse());
}
function uniqueAnchors(a, b, a0, a1, b0, b1) {
  const once = (s, from, to) => {
    const at = /* @__PURE__ */ new Map();
    for (let i = from; i < to; i++) at.set(s[i], at.has(s[i]) ? -1 : i);
    return at;
  };
  const inB = once(b, b0, b1);
  const pairs = [...once(a, a0, a1)].filter(([k, i]) => i >= 0 && (inB.get(k) ?? -1) >= 0).map(([k, i]) => [i, inB.get(k)]);
  const ends = [];
  const prev = [];
  pairs.forEach(([, y], k) => {
    let lo = 0;
    let hi = ends.length;
    while (lo < hi) {
      const mid = lo + hi >> 1;
      if (pairs[ends[mid]][1] < y) lo = mid + 1;
      else hi = mid;
    }
    prev[k] = lo ? ends[lo - 1] : -1;
    ends[lo] = k;
  });
  const run = [];
  for (let k = ends.length ? ends[ends.length - 1] : -1; k >= 0; k = prev[k]) run.push(pairs[k]);
  return run.reverse();
}
function pairSimilar(n, m, score2, min) {
  if (!n || !m || n * m > 4e4) return [];
  const w = m + 1;
  const best = new Float64Array((n + 1) * w);
  const s = new Float64Array(n * m);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const v = score2(i, j);
      s[i * m + j] = v >= min ? v : 0;
      const pair = v >= min ? v + best[(i + 1) * w + j + 1] : 0;
      best[i * w + j] = Math.max(pair, best[(i + 1) * w + j], best[i * w + j + 1]);
    }
  }
  const out = [];
  for (let i = 0, j = 0; i < n && j < m; ) {
    const v = s[i * m + j];
    if (v && best[i * w + j] === v + best[(i + 1) * w + j + 1]) out.push([i++, j++]);
    else if (best[i * w + j] === best[(i + 1) * w + j]) i++;
    else j++;
  }
  return out;
}
function gaps(pairs, n, m) {
  const out = [];
  let i = 0;
  let j = 0;
  for (const [x, y] of [...pairs, [n, m]]) {
    if (x > i || y > j) out.push([i, x, j, y]);
    i = x + 1;
    j = y + 1;
  }
  return out;
}
const words = (s) => s.match(/[\p{L}\p{N}_]+|\s+|[^\p{L}\p{N}_\s]/gu) ?? [];
function similarity(a, b) {
  if (a === b) return 1;
  const x = words(a).filter((w) => w.trim());
  const y = words(b).filter((w) => w.trim());
  if (!x.length || !y.length) return 0;
  const left = /* @__PURE__ */ new Map();
  for (const w of x) left.set(w, (left.get(w) ?? 0) + 1);
  let same2 = 0;
  for (const w of y) {
    const n = left.get(w) ?? 0;
    if (n) {
      same2++;
      left.set(w, n - 1);
    }
  }
  return 2 * same2 / (x.length + y.length);
}
function diffText(before, after, by = "word") {
  const split = by === "word" ? words : (s) => s.split("\n");
  const glue = by === "word" ? "" : "\n";
  const a = split(before);
  const b = split(after);
  const out = [];
  const push2 = (op, parts) => {
    if (!parts.length) return;
    const last = out[out.length - 1];
    if (last?.op === op) last.text += glue + parts.join(glue);
    else out.push({ op, text: parts.join(glue) });
  };
  let i = 0;
  let j = 0;
  for (const [x, y] of [...lcs(a, b), [a.length, b.length]]) {
    push2("del", a.slice(i, x));
    push2("ins", b.slice(j, y));
    if (x < a.length) push2("same", [a[x]]);
    i = x + 1;
    j = y + 1;
  }
  return out;
}
const INLINE = /* @__PURE__ */ new Set(["text", "hardBreak"]);
function plainText(node) {
  return walk(node, false).trim();
}
function contentKey(node) {
  return walk(node, true).trim();
}
function walk(node, deep) {
  if (node.type === "text") {
    const text2 = (node.text ?? "").replace(/\u00a0/g, " ");
    const href = deep && node.marks?.find((m) => m.type === "link")?.attrs?.href;
    return href ? `${text2}${href}` : text2;
  }
  if (node.type === "hardBreak") return "\n";
  if (node.type === "image") return deep ? `${node.attrs?.src ?? ""}` : "";
  const parts = (node.content ?? []).map((c) => walk(c, deep));
  const inline = (node.content ?? []).every((c) => INLINE.has(c.type ?? ""));
  return parts.join(inline ? "" : "\n");
}
function toGrid(table2) {
  const rows = [];
  const headerRow = [];
  let id = 0;
  (table2.content ?? []).forEach((row, r) => {
    rows[r] ??= [];
    headerRow[r] = !!row.content?.length && row.content.every((c2) => c2.type === "tableHeader");
    let c = 0;
    for (const node of row.content ?? []) {
      while (rows[r][c]) c++;
      const cell = { text: plainText(node), key: contentKey(node), id: id++ };
      const height = Math.min(Number(node.attrs?.rowspan) || 1, (table2.content ?? []).length - r);
      const width2 = Number(node.attrs?.colspan) || 1;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width2; x++) (rows[r + y] ??= [])[c + x] = cell;
      }
      c += width2;
    }
  });
  const width = Math.max(0, ...rows.map((r) => r.length));
  for (const r of rows) for (let c = 0; c < width; c++) r[c] ??= { text: "", key: "", id: id++ };
  const usable = (r) => r.length > 0 && new Set(r.map((c) => c.text)).size === r.length && r.every((c) => c.text);
  let header = -1;
  for (let r = 0; r < Math.min(rows.length - 1, 3); r++) {
    const spread = new Set(rows[r].map((c) => c.id)).size > 1 || width === 1;
    if (spread && (headerRow[r] || header < 0 && usable(rows[r]))) header = r;
    else if (header >= 0) break;
  }
  const names = Array.from({ length: width }, (_, c) => header >= 0 && rows[header][c].text || `#${c + 1}`);
  return { rows, header, names };
}
const bodyOf = (g) => g.rows.filter((_, r) => r !== g.header);
function isNumbering(g, c) {
  if (/^(번호|순번|no\.?|#|№|seq\.?)$/i.test(g.names[c])) return true;
  const v = bodyOf(g).map((r) => r[c].text);
  return v.length > 2 && v.every((x, i) => x === String(i + 1));
}
function matchColumns(a, b) {
  const named = (g) => {
    const seen2 = /* @__PURE__ */ new Map();
    return g.names.map((n) => {
      const k = n.replace(/\s+/g, "").toLowerCase();
      seen2.set(k, (seen2.get(k) ?? 0) + 1);
      return `${k}/${seen2.get(k)}`;
    });
  };
  const [an, bn] = [named(a), named(b)];
  const pairs = an.flatMap((k, i) => bn.includes(k) ? [[i, bn.indexOf(k)]] : []);
  const restA = an.map((_, i) => i).filter((i) => !pairs.some((p2) => p2[0] === i));
  const restB = bn.map((_, j) => j).filter((j) => !pairs.some((p2) => p2[1] === j));
  const values = (g, c) => bodyOf(g).map((r) => r[c].text);
  const same2 = (i, j) => {
    const x = values(a, restA[i]);
    const y = values(b, restB[j]);
    if (!x.some(Boolean) || !y.some(Boolean)) return restA[i] === restB[j] && a.names.length === b.names.length ? 0.6 : 0;
    return lcs(x, y).filter(([p2]) => x[p2]).length / Math.max(1, x.filter(Boolean).length);
  };
  const renamed = pairSimilar(restA.length, restB.length, same2, 0.5).map(([i, j]) => [restA[i], restB[j]]);
  return { pairs: [...pairs, ...renamed].sort((p2, q) => p2[1] - q[1]), renamed };
}
function keyColumn(a, b, names, pairs, skip) {
  let best = -1;
  let bestScore = 0;
  pairs.forEach(([i, j], p2) => {
    if (skip.has(p2) || !a.length || !b.length) return;
    const x = a.map((r) => r[i].text).filter(Boolean);
    const y = b.map((r) => r[j].text).filter(Boolean);
    const unique = Math.min(new Set(x).size / a.length, new Set(y).size / b.length);
    if (unique < 0.7) return;
    const inB = new Set(y);
    const shared = x.filter((v) => inB.has(v)).length / Math.max(1, Math.min(x.length, y.length));
    const likely = /필드|항목|컬럼|칼럼|파라미터|field|column|param|(^|\W)id$|코드|code|key|이름|name|(?<!설)명$/i.test(names[j]) ? 0.4 : 0;
    const score2 = unique + shared + likely - p2 * 0.01;
    if (score2 > bestScore) {
      best = p2;
      bestScore = score2;
    }
  });
  return best;
}
function diffTables(before, after) {
  const a = toGrid(before);
  const b = toGrid(after);
  const { pairs, renamed } = matchColumns(a, b);
  const used = (side, c) => pairs.some((p2) => p2[side] === c);
  const numbering = new Set(pairs.flatMap(([i, j], p2) => isNumbering(a, i) && isNumbering(b, j) ? [p2] : []));
  const out = {
    columnsAdded: b.names.filter((_, c) => !used(1, c)),
    columnsRemoved: a.names.filter((_, c) => !used(0, c)),
    columnsRenamed: renamed.map(([i, j]) => [a.names[i], b.names[j]]),
    rows: [],
    reordered: false
  };
  const ra = bodyOf(a);
  const rb = bodyOf(b);
  const compared = pairs.filter((_, p2) => !numbering.has(p2));
  const sig = (row, side) => compared.map((p2) => row[p2[side]].key).join("");
  const [sa, sb] = [ra.map((r) => sig(r, 0)), rb.map((r) => sig(r, 1))];
  const match = /* @__PURE__ */ new Map();
  const key = keyColumn(ra, rb, b.names, pairs, numbering);
  if (key >= 0) {
    const [i, j] = pairs[key];
    const waiting = /* @__PURE__ */ new Map();
    ra.forEach((r, x) => r[i].text && waiting.set(r[i].text, [...waiting.get(r[i].text) ?? [], x]));
    const take = (y, exact) => {
      const list = waiting.get(rb[y][j].text);
      const at = list?.findIndex((x) => !exact || sa[x] === sb[y]) ?? -1;
      if (at >= 0 && !match.has(y)) match.set(y, list.splice(at, 1)[0]);
    };
    rb.forEach((_, y) => take(y, true));
    rb.forEach((_, y) => take(y, false));
  } else {
    for (const [x, y] of lcs(sa, sb)) match.set(y, x);
  }
  const taken = new Set(match.values());
  const restA = ra.map((_, x) => x).filter((x) => !taken.has(x));
  const restB = rb.map((_, y) => y).filter((y) => !match.has(y));
  const alike = (p2, q) => {
    let same2 = 0;
    let filled2 = 0;
    for (const [i, j] of compared) {
      const [x, y] = [ra[restA[p2]][i].text, rb[restB[q]][j].text];
      if (!x && !y) continue;
      filled2++;
      if (x === y) same2++;
    }
    return same2 >= 2 || compared.length <= 2 ? same2 / Math.max(1, filled2) : 0;
  };
  for (const [p2, q] of pairSimilar(restA.length, restB.length, alike, key >= 0 ? 0.6 : 0.5)) match.set(restB[q], restA[p2]);
  const nameOf = (row, side) => {
    const own = key >= 0 ? row[pairs[key][side]].text : "";
    return own || compared.map((p2) => row[p2[side]].text).find(Boolean) || row.map((c) => c.text).find(Boolean) || "";
  };
  const filled = (row, g, side) => {
    const seen2 = /* @__PURE__ */ new Set();
    return row.flatMap((c, i) => {
      if (!c.text || seen2.has(c.id) || isNumbering(g, i)) return [];
      seen2.add(c.id);
      return [{ column: g.names[i], before: side ? "" : c.text, after: side ? c.text : "" }];
    });
  };
  const matched = new Set(match.values());
  const removed = ra.map((_, x) => x).filter((x) => !matched.has(x) && ra[x].some((c) => c.key));
  const dropRemoved = (before2) => {
    while (removed.length && removed[0] < before2) {
      const row = ra[removed.shift()];
      out.rows.push({ op: "removed", name: nameOf(row, 0), cells: filled(row, a, 0) });
    }
  };
  const reported = /* @__PURE__ */ new Set();
  let last = -1;
  rb.forEach((row, y) => {
    const x = match.get(y);
    if (x === void 0) {
      if (row.some((c) => c.key)) out.rows.push({ op: "added", name: nameOf(row, 1), cells: filled(row, b, 1) });
      return;
    }
    if (x < last) out.reordered = true;
    last = Math.max(last, x);
    dropRemoved(x);
    const cells = compared.flatMap(([i, j]) => {
      const [p2, q] = [ra[x][i], row[j]];
      if (p2.key === q.key) return [];
      const once = `${p2.id}/${q.id}`;
      if (reported.has(once)) return [];
      reported.add(once);
      return [{ column: b.names[j], before: p2.text, after: q.text, ...p2.text === q.text ? { hidden: true } : {} }];
    });
    if (cells.length) out.rows.push({ op: "changed", name: nameOf(ra[x], 0) || nameOf(row, 1), cells });
  });
  dropRemoved(Infinity);
  const any = out.rows.length || out.columnsAdded.length || out.columnsRemoved.length || out.columnsRenamed.length || out.reordered;
  return any ? out : null;
}
function tableSimilarity(before, after) {
  const [a, b] = [toGrid(before), toGrid(after)];
  const share = (x, y) => {
    const inY = new Set(y);
    return x.length || y.length ? 2 * x.filter((v) => inY.has(v)).length / (x.length + y.length) : 0;
  };
  const cells = (g) => [...new Set(bodyOf(g).flatMap((r) => r.map((c) => c.text)).filter(Boolean))];
  return 0.5 * share(a.names, b.names) + 0.5 * share(cells(a), cells(b));
}
function flatten(doc) {
  const out = [];
  const heads = [];
  const visit = (node, form) => {
    switch (node.type) {
      case "bulletList":
      case "orderedList":
        node.content?.forEach((item) => item.content?.forEach((c) => visit(c, `${form}${node.type === "bulletList" ? "•" : "1"}`)));
        return;
      case "blockquote":
        node.content?.forEach((c) => visit(c, `${form}>`));
        return;
    }
    const text2 = plainText(node);
    const key = contentKey(node);
    if (node.type === "heading") {
      const level = Number(node.attrs?.level) || 1;
      while (heads.length && heads[heads.length - 1].level >= level) heads.pop();
      if (text2) heads.push({ level, text: text2 });
      form += `h${level}`;
    }
    const kind = node.type === "heading" ? "heading" : node.type === "table" ? "table" : node.type === "codeBlock" ? "code" : node.type === "horizontalRule" ? "divider" : node.type === "image" || !text2 && key ? "image" : "text";
    if (kind === "text" && !key) return;
    if (kind === "heading" && !text2) return;
    const grid = kind === "table" ? toGrid(node).rows.map((r) => r.map((c) => c.key).join("")).join("") : key;
    out.push({ kind, form, key: grid, text: text2, node, trail: heads.map((h2) => h2.text) });
  };
  doc.content?.forEach((n) => visit(n, ""));
  return out;
}
function score(a, b) {
  if (a.kind !== b.kind) return a.key === b.key && a.kind !== "table" && b.kind !== "table" ? 1 : 0;
  if (a.kind === "table") return tableSimilarity(a.node, b.node);
  if (a.kind === "image" || a.kind === "divider") return 0.5;
  return similarity(a.text, b.text);
}
function diffDocs(before, after) {
  const a = flatten(before);
  const b = flatten(after);
  const sig = (x) => `${x.kind}${x.form}${x.key}`;
  const found = [];
  const goneA = [];
  const newB = [];
  const exact = lcs(a.map(sig), b.map(sig));
  for (const [i0, i1, j0, j1] of gaps(exact, a.length, b.length)) {
    const reworded = i1 - i0 === 1 && j1 - j0 === 1 && a[i0].kind === "heading" && a[i0].form === b[j0].form;
    const pairs = pairSimilar(i1 - i0, j1 - j0, (i, j) => reworded ? 1 : score(a[i0 + i], b[j0 + j]), 0.35).map(([i, j]) => [i0 + i, j0 + j]);
    const pairedB = new Set(pairs.map((p2) => p2[1]));
    let next = j0;
    const pairOf = new Map(pairs.map(([i, j]) => [i, j]));
    for (let i = i0; i < i1; i++) {
      const j = pairOf.get(i);
      if (j === void 0) goneA.push({ i, at: next });
      else {
        next = j + 1;
        const change = changed(a[i], b[j]);
        if (change) found.push({ at: j, trail: b[j].trail, change });
      }
    }
    for (let j = j0; j < j1; j++) if (!pairedB.has(j)) newB.push(j);
  }
  const gone = /* @__PURE__ */ new Map();
  goneA.forEach((g, n) => gone.set(sig(a[g.i]), [...gone.get(sig(a[g.i])) ?? [], n]));
  const moved = /* @__PURE__ */ new Set();
  for (const j of newB) {
    const from = b[j].kind === "divider" ? void 0 : gone.get(sig(b[j]))?.shift();
    if (from !== void 0) moved.add(from);
    found.push({ at: j, trail: b[j].trail, change: whole(from === void 0 ? "added" : "moved", b[j]) });
  }
  goneA.forEach((g, n) => {
    if (!moved.has(n)) found.push({ at: g.at - 0.5, trail: a[g.i].trail, change: whole("removed", a[g.i]) });
  });
  const out = [];
  for (const { trail, change } of found.sort((x, y) => x.at - y.at)) {
    const last = out[out.length - 1];
    if (last && last.trail.join("") === trail.join("")) last.changes.push(change);
    else out.push({ trail, changes: [change] });
  }
  return out;
}
function whole(op, x) {
  const change = {
    op,
    kind: x.kind,
    before: op === "added" ? "" : x.text,
    after: op === "removed" ? "" : x.text
  };
  if (x.kind === "table") {
    const g = toGrid(x.node);
    change.size = { rows: g.rows.length - (g.header >= 0 ? 1 : 0), columns: g.header >= 0 ? g.names : [] };
  }
  return change;
}
function changed(a, b) {
  const change = { op: "changed", kind: b.kind, before: a.text, after: b.text };
  if (b.kind === "table") {
    const table2 = diffTables(a.node, b.node);
    return table2 && { ...change, before: "", after: "", table: table2 };
  }
  if (a.text === b.text) {
    const pictures = (k) => (k.match(/\u0003[^\u0003]*\u0003/g) ?? []).join();
    change.note = a.key === b.key ? b.kind === "heading" && a.kind === "heading" ? "level" : "form" : pictures(a.key) !== pictures(b.key) ? "image" : "link";
  }
  return change;
}
const SHOWN = 4;
const short = (s, max = 24) => {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
};
function summarize(sections, lang) {
  const ko2 = lang === "ko";
  const word = {
    added: ko2 ? "추가" : "added",
    removed: ko2 ? "삭제" : "removed",
    changed: ko2 ? "변경" : "changed",
    moved: ko2 ? "위치 이동" : "moved"
  };
  const column = ko2 ? "열" : "column";
  const quote = (s) => `'${short(s)}'`;
  const items = [];
  for (const { trail, changes } of sections) {
    const place = trail[trail.length - 1] ?? "";
    const head = changes.find((c) => c.kind === "heading" && c.op !== "changed" && (c.after || c.before) === place);
    if (head) {
      items.push(`${quote(place)} ${word[head.op]}`);
      continue;
    }
    let textEdits = 0;
    for (const c of changes) {
      if (c.table) {
        const t = c.table;
        const own = [
          ...t.columnsAdded.map((n) => `${quote(n)} ${column} ${word.added}`),
          ...t.columnsRemoved.map((n) => `${quote(n)} ${column} ${word.removed}`),
          ...t.columnsRenamed.map(([x, y]) => `${column} ${quote(x)} → ${quote(y)}`),
          ...t.rows.map((r) => {
            if (r.op !== "changed") return `${short(r.name)} ${word[r.op]}`;
            if (r.cells.length > 2) return `${short(r.name)} ${word.changed}`;
            return `${short(r.name)} ${r.cells.map((x) => {
              const values = !x.hidden && x.before.length <= 24 && x.after.length <= 24;
              if (!values || !x.before && !x.after) return `${short(x.column)} ${word.changed}`;
              if (!x.before) return `${short(x.column)} ${quote(x.after)} ${word.added}`;
              if (!x.after) return `${short(x.column)} ${quote(x.before)} ${word.removed}`;
              return `${short(x.column)} ${short(x.before)} → ${short(x.after)}`;
            }).join(", ")}`;
          })
        ];
        if (own.length > SHOWN && place) {
          const n = (op) => t.rows.filter((r) => r.op === op).length;
          const counts = ["added", "removed", "changed"].filter((op) => n(op)).map((op) => `${word[op]} ${n(op)}`);
          items.push(`${quote(place)} ${ko2 ? "표" : "table"}${counts.length ? ` (${counts.join(", ")})` : ` ${word.changed}`}`);
        } else items.push(...own);
      } else if (c.kind === "table") items.push(`${place ? `${quote(place)} ` : ""}${ko2 ? "표" : "table"} ${word[c.op]}`);
      else if (c.kind === "heading") items.push(c.op === "changed" ? `${quote(c.before)} → ${quote(c.after)}` : `${quote(c.after || c.before)} ${word[c.op]}`);
      else textEdits++;
    }
    if (textEdits) items.push(place ? `${quote(place)} ${ko2 ? "내용" : "text"} ${word.changed}` : ko2 ? "본문 변경" : "text changed");
  }
  const unique = [...new Set(items)];
  const rest = unique.length - SHOWN;
  const line = unique.slice(0, SHOWN).join(", ");
  return rest > 0 ? `${line} ${ko2 ? `외 ${rest}건` : `and ${rest} more`}` : line;
}
const COLUMN = {
  number: /^(번호|순번|no\.?|#|№)$/i,
  date: /일자|날짜|일시|(개정|변경|수정|작성)일|date/i,
  version: /버전|version|차수|^rev\.?$|^ver\.?$/i,
  content: /내역|내용|사유|설명|change|description|summary/i,
  author: /작성자|수정자|변경자|개정자|담당|author|editor/i
};
function roles(names) {
  const out = {};
  names.forEach((name, i) => {
    const role = Object.keys(COLUMN).find((r) => out[r] === void 0 && COLUMN[r].test(name.trim()));
    if (role) out[role] = i;
  });
  return out;
}
function isRevisionTable(table2) {
  if (table2.type !== "table") return false;
  const grid = toGrid(table2);
  const r = roles(grid.names);
  return grid.header >= 0 && r.version !== void 0 && r.content !== void 0 && r.date !== void 0;
}
function withoutRevisionTable(doc) {
  const at = doc.content?.findIndex(isRevisionTable) ?? -1;
  return at < 0 ? doc : { ...doc, content: doc.content.filter((_, i) => i !== at) };
}
const bare = (version) => version.trim().replace(/^v(er)?\.?\s*(?=\d)/i, "").toLowerCase();
function find(doc) {
  let found = null;
  doc.forEach((table2, pos) => {
    if (found || table2.type.name !== "table") return;
    const json2 = table2.toJSON();
    if (!isRevisionTable(json2)) return;
    const { header, names } = toGrid(json2);
    let plain = true;
    table2.forEach((row) => {
      if (row.childCount !== names.length) plain = false;
      row.forEach((c) => {
        if (c.attrs.colspan !== 1 || c.attrs.rowspan !== 1) plain = false;
      });
    });
    if (plain) found = { pos, table: table2, header, role: roles(names) };
  });
  return found;
}
const cellText = (row, i) => i === void 0 ? "" : row.child(i).textContent.trim();
function hasVersion(f, label) {
  let has = false;
  f.table.forEach((row, _o, i) => {
    if (i > f.header && bare(cellText(row, f.role.version)) === bare(label)) has = true;
  });
  return has;
}
function revisionTable(doc, label) {
  const f = find(doc);
  return f && { listed: hasVersion(f, label) };
}
function dateLike(sample, now = /* @__PURE__ */ new Date()) {
  const m = /^(\d{4}|\d{2})(\D{1,3})(\d{1,2})(\D{1,3})(\d{1,2})(\D{0,2})$/.exec(sample.trim());
  const two = (n) => String(n).padStart(2, "0");
  const [y, mo, d] = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  if (!m) return /^\d{8}$/.test(sample.trim()) ? `${y}${two(mo)}${two(d)}` : `${y}-${two(mo)}-${two(d)}`;
  const pad = m[3].length === 2 && m[5].length === 2 ? two : String;
  return `${m[1].length === 2 ? two(y % 100) : y}${m[2]}${pad(mo)}${m[4]}${pad(d)}${m[6]}`;
}
function addRevision(editor, label, content) {
  const f = find(editor.state.doc);
  if (!f || hasVersion(f, label)) return false;
  const { table: table2, role, header, pos } = f;
  const { tableCell, paragraph } = editor.schema.nodes;
  const rows = [];
  table2.forEach((row2, offset, i) => {
    if (i > header) rows.push({ row: row2, pos: pos + 1 + offset });
  });
  const columns = table2.child(header).childCount;
  const isEmpty = (row2) => Array.from({ length: columns }, (_, i) => i).every((i) => i === role.number || !cellText(row2, i) && row2.child(i).textContent === "" && !row2.child(i).firstChild?.isAtom);
  const used = rows.filter((r) => !isEmpty(r.row));
  const order = (a, b) => a.localeCompare(b, "en", { numeric: true });
  const [first, last] = [used[0]?.row, used[used.length - 1]?.row];
  const compare = first && last && first !== last ? order(bare(cellText(first, role.version)), bare(cellText(last, role.version))) || order(cellText(first, role.date), cellText(last, role.date)) : 0;
  const newestFirst = compare > 0;
  const like = newestFirst ? first : last;
  const number = Number(cellText(like ?? table2.child(header), role.number));
  const values = {
    number: number ? String(number + 1) : used.length ? "" : "1",
    date: dateLike(cellText(like ?? table2.child(header), role.date)),
    version: like && /^\d/.test(cellText(like, role.version)) ? label.replace(/^v(er)?\.?\s*(?=\d)/i, "") : label,
    content,
    author: like ? cellText(like, role.author) : ""
  };
  const cells = Array.from({ length: columns }, (_, i) => {
    const r = Object.keys(role).find((k) => role[k] === i);
    const lines = ((r && values[r]) ?? "").split("\n");
    const model = (like ?? table2.child(header)).child(i);
    return (like ? model.type : tableCell).create(
      like ? model.attrs : { colwidth: model.attrs.colwidth },
      lines.map((line) => paragraph.create(null, line ? editor.schema.text(line) : null))
    );
  });
  const row = editor.schema.nodes.tableRow.create(null, cells);
  const tr = editor.state.tr;
  const next = newestFirst ? void 0 : rows[used.length ? rows.indexOf(used[used.length - 1]) + 1 : 0];
  if (next) tr.replaceWith(next.pos, next.pos + next.row.nodeSize, row);
  else if (newestFirst) tr.insert(rows[0].pos, row);
  else tr.insert(pos + table2.nodeSize - 1, row);
  editor.view.dispatch(closeHistory(tr));
  return true;
}
const useProjectStore = create((set) => ({
  project: null,
  versions: [],
  setProject: (project) => set({ project })
}));
function activeDoc() {
  const path = useDocumentStore.getState().filePath;
  const { project } = useProjectStore.getState();
  if (!path || !project || !/[\\/]/.test(path[project.root.length] ?? "") || !path.startsWith(project.root)) return null;
  const { tabs, activeId } = useTabsStore.getState();
  return { path, docId: tabs.find((t) => t.id === activeId)?.docId ?? null };
}
const inProject = () => activeDoc() !== null;
async function refreshVersions() {
  const doc = activeDoc();
  const versions = doc?.docId ? await window.api.versionList(doc.path, doc.docId) : [];
  if (activeDoc()?.path === doc?.path) useProjectStore.setState({ versions });
}
async function refreshProject() {
  useProjectStore.setState({ project: await window.api.projectCurrent() });
  await refreshVersions();
}
async function chooseProject() {
  const project = await window.api.projectChoose();
  if (!project) return false;
  useProjectStore.setState({ project });
  await refreshVersions();
  return true;
}
async function switchProject(path) {
  const project = await window.api.projectOpen(path);
  const d = dict();
  if (!project) return showAlert({ title: d.projectMissing, message: path, ok: d.ok });
  useProjectStore.setState({ project });
  await refreshVersions();
}
async function closeProject() {
  await window.api.projectClose();
  useProjectStore.setState({ project: null, versions: [] });
}
async function openProjectDoc(editor, path) {
  await openTab(editor, await window.api.projectOpenDoc(path));
}
function nextLabel(last) {
  const m = /^(.*?)(\d+)\.(\d+)$/.exec(last ?? "");
  return m ? `${m[1]}${m[2]}.${Number(m[3]) + 1}` : "v1.0";
}
async function changesSince(editor, v) {
  const doc = activeDoc();
  const file = v && doc?.docId ? await window.api.versionRead(doc.docId, v.id) : null;
  if (!file) return "";
  const sections = diffDocs(withoutRevisionTable(file.tiptapDoc), withoutRevisionTable(editor.getJSON()));
  return summarize(sections, useDocumentStore.getState().lang);
}
async function makeVersion(editor) {
  const d = dict();
  const { versions } = useProjectStore.getState();
  const used = new Set(versions.map((v) => v.label));
  const id = useTabsStore.getState().activeId;
  const last = versions.find((v) => v.named);
  const suggested = nextLabel(last?.label);
  const changes = await changesSince(editor, last);
  if (useTabsStore.getState().activeId !== id) return;
  const revisions = revisionTable(editor.state.doc, suggested);
  const answer = await askFields({
    title: d.versionMake,
    label: d.versionLabel,
    initial: suggested,
    second: { label: d.versionNote, placeholder: d.versionNoteHint, initial: changes },
    check: revisions ? { label: d.versionAddRevision, initial: !revisions.listed } : void 0,
    ok: d.versionMakeOk,
    cancel: d.cancel,
    validate: (v) => !v.trim() ? d.versionLabelEmpty : used.has(v.trim()) ? d.versionLabelUsed : null
  });
  if (!answer || useTabsStore.getState().activeId !== id) return;
  if (answer.checked) addRevision(editor, answer.value.trim(), answer.second.trim());
  const needsSave = useDocumentStore.getState().dirty || !activeDoc()?.docId;
  if (needsSave && !await saveTab(editor, id)) return;
  const doc = activeDoc();
  if (!doc) return;
  const error = await window.api.versionName(doc.path, answer.value, answer.second);
  if (error) await alertFailure(d.versionFailed, error);
}
async function readVersion(v) {
  const doc = activeDoc();
  const file = doc?.docId ? await window.api.versionRead(doc.docId, v.id) : null;
  if (!file) await showAlert({ title: dict().versionUnreadable, ok: dict().ok });
  return file;
}
async function restoreVersion(editor, v, name) {
  const d = dict();
  const id = useTabsStore.getState().activeId;
  const dirty = useDocumentStore.getState().dirty;
  const choice = await askChoice({
    title: d.versionRestoreTitle.replace("{name}", name),
    message: dirty ? d.versionRestoreDirty : d.versionRestoreMessage,
    buttons: [
      { value: "restore", label: d.versionRestore, kind: "primary" },
      { value: "cancel", label: d.cancel }
    ]
  });
  if (choice !== "restore" || useTabsStore.getState().activeId !== id) return false;
  if (dirty && !await saveTab(editor, id)) return false;
  const file = await readVersion(v);
  if (!file || useTabsStore.getState().activeId !== id) return false;
  if (replaceContent(editor, file)) return true;
  await showAlert({ title: d.versionUnreadable, message: d.newerFile, ok: d.ok });
  return false;
}
async function deleteVersion(v, name) {
  const d = dict();
  const doc = activeDoc();
  if (!doc?.docId) return;
  const choice = await askChoice({
    title: d.versionDeleteTitle.replace("{name}", name),
    message: d.versionDeleteMessage,
    buttons: [
      { value: "cancel", label: d.cancel },
      { value: "delete", label: d.versionDelete, kind: "danger" }
    ]
  });
  if (choice === "delete" && !await window.api.versionDelete(doc.docId, v.id)) {
    await alertFailure(d.versionDeleteFailed, void 0);
  }
}
const text = (t, bold = false) => ({ type: "text", text: t, ...bold ? { marks: [{ type: "bold" }] } : {} });
const p = (...content) => content.length ? { type: "paragraph", content } : { type: "paragraph" };
const h = (level, t) => ({ type: "heading", attrs: { level }, content: [text(t)] });
const table = (...rows) => ({
  type: "table",
  content: rows.map((cells, r) => ({
    type: "tableRow",
    content: cells.map((c) => ({ type: r === 0 ? "tableHeader" : "tableCell", content: [c ? p(text(c)) : p()] }))
  }))
});
function starterDoc(lang) {
  const ko2 = lang === "ko";
  const tr = (k, e) => ko2 ? k : e;
  const today = (/* @__PURE__ */ new Date()).toLocaleDateString("sv-SE");
  const fields = [tr("번호", "No."), tr("필드명", "Field"), tr("설명", "Description"), tr("타입", "Type"), tr("길이", "Length"), tr("필수", "Required"), tr("비고", "Notes")];
  return {
    title: tr("인터페이스 정의서", "Interface Specification"),
    doc: {
      type: "doc",
      content: [
        h(1, tr("개정 이력", "Revision History")),
        table([tr("일자", "Date"), tr("버전", "Version"), tr("개정 내역", "Changes"), tr("작성자", "Author")], [today, "1.0", tr("최초 작성", "First version"), ""]),
        h(1, tr("개요", "Overview")),
        p(text(tr("이 문서가 다루는 시스템과 연계 목적을 적으세요.", "Describe the systems involved and why they are connected."))),
        h(1, tr("인터페이스 방식", "Connection")),
        p(text(tr("연계 방식(REST API, DB 링크, 파일 전송 등)과 주기를 적으세요.", "Describe the method (REST API, database link, file transfer, …) and how often it runs."))),
        h(1, tr("인터페이스 목록", "Interfaces")),
        table([tr("번호", "No."), tr("인터페이스 ID", "Interface ID"), tr("이름", "Name"), tr("보내는 곳", "From"), tr("받는 곳", "To"), tr("주기", "Schedule")], ["1", "IF_001", "", "", "", ""]),
        h(1, tr("인터페이스 상세", "Details")),
        h(2, "IF_001"),
        p(text(tr("설명: ", "Purpose: "), true)),
        h(3, tr("요청", "Request")),
        table(fields, ["1", "", "", "", "", "", ""]),
        h(3, tr("응답", "Response")),
        table(fields, ["1", "", "", "", "", "", ""]),
        h(3, tr("예시", "Example")),
        { type: "codeBlock", attrs: { language: "json" }, content: [text('{\n  "code": "0000",\n  "message": "OK"\n}')] },
        p()
      ]
    }
  };
}
function StartPanel({
  editor,
  onOpen,
  onOpenPath,
  onProject
}) {
  const { t, lang } = useI18n();
  const isNew = useDocumentStore((s) => !s.filePath);
  const activeId = useTabsStore((s) => s.activeId);
  const empty = useEditorState({ editor, selector: ({ editor: editor2 }) => editor2.isEmpty });
  const project = useProjectStore((s) => s.project);
  const visible = isNew && empty;
  const [recent, setRecent] = reactExports.useState([]);
  reactExports.useEffect(() => {
    if (visible) void window.api.recentList().then((l) => setRecent(l.slice(0, 5)));
  }, [visible, activeId]);
  if (!visible) return null;
  const useStarter = () => {
    const { title, doc } = starterDoc(lang);
    if (!useDocumentStore.getState().title) useDocumentStore.getState().setTitle(title);
    editor.chain().setContent(doc, true).focus("start").run();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "start", "aria-label": t("startTitle"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { children: t("startTitle") }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "start-actions", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", onClick: useStarter, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "table" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("b", { children: t("startTemplate") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: t("startTemplateHint") })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", onClick: onOpen, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "folderOpen" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("b", { children: t("startOpen") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: t("startOpenHint") })
        ] })
      ] }),
      !project && /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", onClick: onProject, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "folder" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("b", { children: t("projectOpen") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: t("startProjectHint") })
        ] })
      ] })
    ] }),
    recent.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: t("recentDocs") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "start-recent", children: recent.map((path) => /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", title: path, onClick: () => onOpenPath(path), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "file", size: 16 }),
        path.split(/[\\/]/).pop()
      ] }) }, path)) })
    ] })
  ] });
}
const lastPart = (p2) => p2.split(/[\\/]/).filter(Boolean).pop() ?? p2;
function ProjectPanel({ onOpenDoc, onClose }) {
  const { t } = useI18n();
  const project = useProjectStore((s) => s.project);
  const current = useDocumentStore((s) => s.filePath);
  const dirty = useDocumentStore((s) => s.dirty);
  const [recent, setRecent] = reactExports.useState([]);
  reactExports.useEffect(() => void window.api.projectRecent().then(setRecent), [project?.root]);
  const others = recent.filter((p2) => p2 !== project?.root);
  const menu = [
    { label: t("projectOther"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "folderOpen", size: 16 }), run: () => void chooseProject() },
    ...others.slice(0, 5).map((p2) => ({ label: lastPart(p2), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "folder", size: 16 }), run: () => void switchProject(p2) })),
    { label: t("projectReveal"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "link", size: 16 }), run: () => void window.api.projectReveal() },
    { label: t("projectClose"), icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "close", size: 16 }), run: () => void closeProject() }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("aside", { className: "project-panel", "aria-label": t("project"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "side-head", children: [
      project ? /* @__PURE__ */ jsxRuntimeExports.jsx(ToolbarMenu, { label: project.name, entries: menu }) : /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { children: t("project") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "theme-close", onClick: onClose, title: t("closePanel"), "aria-label": t("closePanel"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "close", size: 16 }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "side-body", children: !project ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "side-empty", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: t("projectNone") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn modal-btn-primary", onClick: () => void chooseProject(), children: t("projectOpen") }),
      others.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "project-docs", children: others.map((p2) => /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", title: p2, onClick: () => void switchProject(p2), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "folder", size: 16 }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "project-doc-name", children: lastPart(p2) })
      ] }) }, p2)) })
    ] }) : project.docs.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "side-empty", children: t("projectEmpty") }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "project-docs", children: project.docs.map((d, i) => {
      const active = d.path === current;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(reactExports.Fragment, { children: [
        d.folder && d.folder !== project.docs[i - 1]?.folder && /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "project-folder", children: d.folder }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", title: d.path, "aria-current": active || void 0, onClick: () => onOpenDoc(d.path), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "file", size: 16 }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "project-doc-name", children: d.name.replace(/\.html?$/i, "") }),
          d.latest && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "project-doc-version", title: d.changedSince || active && dirty ? t("versionChangedSince").replace("{label}", d.latest) : void 0, children: [
            d.latest,
            (d.changedSince || active && dirty) && " +"
          ] })
        ] }) })
      ] }, d.path);
    }) }) })
  ] });
}
const CURRENT = "current";
function CompareView({
  versions,
  initialFrom,
  current,
  nameOf,
  onClose
}) {
  const { t } = useI18n();
  const [from, setFrom] = reactExports.useState(initialFrom);
  const [to, setTo] = reactExports.useState(CURRENT);
  const [sides, setSides] = reactExports.useState(null);
  reactExports.useEffect(() => {
    let live = true;
    const load = async (id) => {
      if (id === CURRENT) return current;
      const v = versions.find((x) => x.id === id);
      const file = v ? await readVersion(v) : null;
      return file && { title: file.title, doc: file.tiptapDoc };
    };
    setSides(null);
    void Promise.all([load(from), load(to)]).then(([a, b]) => {
      if (!live) return;
      if (a && b) setSides({ from: a, to: b });
      else onClose();
    });
    return () => {
      live = false;
    };
  }, [from, to]);
  reactExports.useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !document.querySelector('[role="alertdialog"]')) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const sections = reactExports.useMemo(() => sides && diffDocs(sides.from.doc, sides.to.doc), [sides]);
  const total = sections?.reduce((n, s) => n + s.changes.reduce((m, c) => m + (c.table ? Math.max(1, c.table.rows.length) : 1), 0), 0) ?? 0;
  const retitled = sides && sides.from.title !== sides.to.title;
  const pick = (label, value, set, withCurrent) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { children: [
    label,
    /* @__PURE__ */ jsxRuntimeExports.jsxs("select", { value, onChange: (e) => set(e.target.value), children: [
      withCurrent && /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: CURRENT, children: t("compareCurrent") }),
      versions.map((v) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: v.id, children: nameOf(v) }, v.id))
    ] })
  ] });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "version-view compare-view", role: "dialog", "aria-label": t("compare"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("b", { children: t("compare") }),
      pick(t("compareFrom"), from, setFrom, false),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "compare-arrow", "aria-hidden": "true", children: "→" }),
      pick(t("compareTo"), to, setTo, true),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "compare-count", role: "status", children: sections && (total || retitled ? t("compareCount").replace("{n}", String(total + (retitled ? 1 : 0))) : "") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn modal-btn-primary", autoFocus: true, onClick: onClose, children: t("versionBack") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "compare-body", children: [
      sections && !total && !retitled && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "compare-none", children: t("compareNone") }),
      retitled && /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: t("compareTitle") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Words, { before: sides.from.title, after: sides.to.title })
      ] }),
      sections?.map((s, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(Section, { section: s }, i)),
      total > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "compare-foot", children: t("compareStyling") })
    ] })
  ] });
}
function Section({ section }) {
  const { t } = useI18n();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: section.trail.length ? section.trail.join(" › ") : t("compareTop") }),
    section.changes.map((c, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(Change, { change: c }, i))
  ] });
}
const OP = {
  added: "opAdded",
  removed: "opRemoved",
  changed: "opChanged",
  moved: "opMoved"
};
const KIND = {
  heading: "kindHeading",
  text: "kindText",
  code: "kindCode",
  image: "kindImage",
  divider: "kindDivider",
  table: "kindTable"
};
const NOTE = {
  level: "noteLevel",
  link: "noteLink",
  image: "noteImage",
  form: "noteForm"
};
function Tag({ op }) {
  const { t } = useI18n();
  return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `compare-tag ${op}`, children: t(OP[op]) });
}
function Change({ change: c }) {
  const { t } = useI18n();
  const text2 = c.after || c.before;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "compare-change", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "compare-what", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Tag, { op: c.op }),
      t(KIND[c.kind]),
      c.note && /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: t(NOTE[c.note]) }),
      c.size && /* @__PURE__ */ jsxRuntimeExports.jsxs("em", { children: [
        t("compareRows").replace("{n}", String(c.size.rows)),
        c.size.columns.length > 0 && ` · ${c.size.columns.join(", ")}`
      ] })
    ] }),
    c.table ? /* @__PURE__ */ jsxRuntimeExports.jsx(TableDiff, { change: c }) : c.kind === "table" || !text2 ? null : c.kind === "code" && c.op === "changed" && !c.note ? /* @__PURE__ */ jsxRuntimeExports.jsx(Lines, { before: c.before, after: c.after }) : c.op === "changed" && !c.note ? /* @__PURE__ */ jsxRuntimeExports.jsx(Words, { before: c.before, after: c.after }) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: `compare-text ${c.kind === "code" ? "code" : ""}`, children: c.op === "removed" ? /* @__PURE__ */ jsxRuntimeExports.jsx("del", { children: text2 }) : c.op === "added" ? /* @__PURE__ */ jsxRuntimeExports.jsx("ins", { children: text2 }) : text2 })
  ] });
}
function Words({ before, after }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "compare-text", children: diffText(before, after).map((p2, i) => p2.op === "del" ? /* @__PURE__ */ jsxRuntimeExports.jsx("del", { children: p2.text }, i) : p2.op === "ins" ? /* @__PURE__ */ jsxRuntimeExports.jsx("ins", { children: p2.text }, i) : p2.text) });
}
function Lines({ before, after }) {
  const pieces = diffText(before, after, "line");
  return /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "compare-text code", children: pieces.map((p2, i) => {
    const lines = p2.text.split("\n");
    if (p2.op !== "same") {
      const El = p2.op;
      return lines.map((l, k) => /* @__PURE__ */ jsxRuntimeExports.jsx(El, { children: l || " " }, `${i}.${k}`));
    }
    const head = i > 0 ? 1 : 0;
    const tail = i < pieces.length - 1 ? 1 : 0;
    const shown = lines.length <= head + tail + 1 ? lines : [...lines.slice(0, head), "⋯", ...lines.slice(lines.length - tail)];
    return shown.map((l, k) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: l || " " }, `${i}.${k}`));
  }) });
}
function TableDiff({ change }) {
  const { t } = useI18n();
  const d = change.table;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "compare-columns", children: [
      d.columnsAdded.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Tag, { op: "added" }),
        " ",
        t("compareColumn"),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("ins", { children: c })
      ] }, `a${c}`)),
      d.columnsRemoved.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Tag, { op: "removed" }),
        " ",
        t("compareColumn"),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("del", { children: c })
      ] }, `r${c}`)),
      d.columnsRenamed.map(([a, b]) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Tag, { op: "changed" }),
        " ",
        t("compareColumn"),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("del", { children: a }),
        " → ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("ins", { children: b })
      ] }, `n${b}`)),
      d.reordered && /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Tag, { op: "moved" }),
        " ",
        t("compareReordered")
      ] })
    ] }),
    d.rows.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("table", { className: "compare-table", children: /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: d.rows.map((r, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(Row, { row: r }, i)) }) })
  ] });
}
function Row({ row }) {
  const { t } = useI18n();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Tag, { op: row.op }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { scope: "row", children: row.name }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: row.cells.filter((c) => row.op === "changed" || (c.before || c.after) !== row.name).map((c, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "compare-cell", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: c.column }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: c.hidden ? /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: t("noteHidden") }) : row.op !== "changed" ? c.before || c.after : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        c.before ? /* @__PURE__ */ jsxRuntimeExports.jsx("del", { children: c.before }) : /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: t("compareEmpty") }),
        " → ",
        c.after ? /* @__PURE__ */ jsxRuntimeExports.jsx("ins", { children: c.after }) : /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: t("compareEmpty") })
      ] }) })
    ] }, i)) })
  ] });
}
function VersionPanel({ editor, onClose }) {
  const { t, lang } = useI18n();
  const project = useProjectStore((s) => s.project);
  const versions = useProjectStore((s) => s.versions);
  const filePath = useDocumentStore((s) => s.filePath);
  const activeId = useTabsStore((s) => s.activeId);
  const [namedOnly, setNamedOnly] = reactExports.useState(false);
  const [viewing, setViewing] = reactExports.useState(null);
  const [comparing, setComparing] = reactExports.useState(null);
  const compare = (v) => {
    setViewing(null);
    setComparing({ from: v.id, title: useDocumentStore.getState().title, doc: editor.getJSON() });
  };
  reactExports.useEffect(() => {
    setViewing(null);
    setComparing(null);
    void refreshVersions();
  }, [activeId, filePath, project?.root]);
  const locale = lang === "ko" ? "ko-KR" : "en-US";
  const day = (ms) => new Date(ms).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric", weekday: "short" });
  const time = (ms) => new Date(ms).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const nameOf = (v) => v.label ?? `${day(v.time)} ${time(v.time)}`;
  const shown = versions.filter((v) => v.named || !namedOnly);
  const view = async (v) => {
    const file = await readVersion(v);
    if (file) setViewing({ version: v, file });
  };
  const restore = async (v) => {
    if (await restoreVersion(editor, v, nameOf(v))) setViewing(null);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("aside", { className: "theme-panel version-panel", "aria-label": t("versions"), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "theme-panel-head", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { children: t("versions") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "theme-close", onClick: onClose, title: t("closePanel"), "aria-label": t("closePanel"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "close", size: 16 }) })
    ] }),
    !project || filePath && !inProject() ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "side-empty", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: t(project ? "versionsOutside" : "versionsNoProject") }),
      !project && /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn modal-btn-primary", onClick: () => void chooseProject(), children: t("projectOpen") })
    ] }) : !filePath ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "side-empty", children: t("versionsUnsaved") }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "version-actions", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn modal-btn-primary", onClick: () => void makeVersion(editor), children: t("versionMake") }),
        versions.some((v) => v.named) && /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "checkbox", checked: namedOnly, onChange: (e) => setNamedOnly(e.target.checked) }),
          t("versionsNamedOnly")
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "side-body", children: [
        versions.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "side-empty", children: t("versionsNone") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("ol", { className: "version-list", children: shown.map((v, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: v.named ? "named" : "", children: [
          day(v.time) !== (i > 0 ? day(shown[i - 1].time) : "") && /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { children: day(v.time) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "version-item", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", className: "version-main", onClick: () => void view(v), children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("b", { children: v.named ? v.label : time(v.time) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: v.named ? time(v.time) : t("versionAuto") }),
              v.note && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: v.note })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "version-icon", onClick: () => compare(v), title: t("compareWithCurrent"), "aria-label": `${nameOf(v)} ${t("compareWithCurrent")}`, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "compare", size: 16 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "version-icon", onClick: () => void restore(v), title: t("versionRestore"), "aria-label": `${nameOf(v)} ${t("versionRestore")}`, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "history", size: 16 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "version-icon", onClick: () => void deleteVersion(v, nameOf(v)), title: t("versionDelete"), "aria-label": `${nameOf(v)} ${t("versionDelete")}`, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "trash", size: 16 }) })
          ] })
        ] }, v.id)) })
      ] })
    ] }),
    viewing && /* @__PURE__ */ jsxRuntimeExports.jsx(VersionView, { file: viewing.file, name: nameOf(viewing.version), onClose: () => setViewing(null), onRestore: () => void restore(viewing.version), onCompare: () => compare(viewing.version) }),
    comparing && /* @__PURE__ */ jsxRuntimeExports.jsx(CompareView, { versions, initialFrom: comparing.from, current: comparing, nameOf, onClose: () => setComparing(null) })
  ] });
}
function VersionView({ file, name, onClose, onRestore, onCompare }) {
  const { t, lang } = useI18n();
  const html = reactExports.useMemo(
    () => exportHtml({ ...file, version: 1, lang, theme: { ...defaultTheme, ...file.theme } }).replace(
      "</head>",
      // No scripts run in the frame: leave out the controls that need them.
      () => '<base href="about:srcdoc"><style>.doc-toc-filter,.doc-sidebar-toggle,.doc-viewbar{display:none!important}</style></head>'
    ),
    [file, lang]
  );
  reactExports.useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !document.querySelector('[role="alertdialog"]')) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "version-view", role: "dialog", "aria-label": name, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("b", { children: name }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("versionViewing") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn", onClick: onCompare, children: t("compareWithCurrent") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn", onClick: onRestore, children: t("versionRestore") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn modal-btn-primary", autoFocus: true, onClick: onClose, children: t("versionBack") })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("iframe", { title: name, sandbox: "", srcDoc: html })
  ] });
}
class ErrorBoundary extends reactExports.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    window.api.logError(error.stack ?? error.message);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const t = useDocumentStore.getState().lang === "ko" ? ko : en;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "crash", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { children: t.crashTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: t.crashMessage }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "modal-btn modal-btn-primary", onClick: () => window.location.reload(), children: t.crashReload })
    ] });
  }
}
function ShortcutsDialog({ onClose }) {
  const { t, lang } = useI18n();
  const okRef = reactExports.useRef(null);
  const mod = navigator.platform.startsWith("Mac") ? "⌘" : "Ctrl";
  const ko2 = lang === "ko";
  const rows = [
    [t("save"), `${mod}+S`],
    [t("saveAs"), `${mod}+Shift+S`],
    [`${t("open")} / ${t("newDoc")}`, `${mod}+O / ${mod}+N`],
    [ko2 ? "PDF / 워드로 내보내기" : "Export as PDF / Word", `${mod}+Shift+E / ${mod}+Shift+W`],
    [ko2 ? "인쇄" : "Print", `${mod}+P`],
    [t("find"), `${mod}+F`],
    [`${t("undo")} / ${t("redo")}`, `${mod}+Z / ${mod}+Y`],
    [`${t("h1Short")} / ${t("h2Short")} / ${t("h3Short")}`, `${mod}+Alt+1 / 2 / 3`],
    [t("paragraph"), `${mod}+Alt+0`],
    [`${t("bold")} / ${t("italic")}`, `${mod}+B / ${mod}+I`],
    [`${t("orderedList")} / ${t("bulletList")}`, `${mod}+Shift+7 / 8`],
    [t("codeBlock"), `${mod}+Alt+C`],
    [ko2 ? "표에서 다음 칸 (마지막 칸이면 행 추가)" : "Next table cell (adds a row at the end)", "Tab"],
    [ko2 ? "다음 탭 / 탭 닫기" : "Next tab / close tab", `Ctrl+Tab / ${mod}+W`]
  ];
  reactExports.useEffect(() => {
    const before = document.activeElement;
    okRef.current?.focus();
    return () => before?.focus?.();
  }, []);
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "modal-overlay", onMouseDown: onClose, onKeyDown: (e) => e.key === "Escape" && onClose(), children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "modal", role: "dialog", "aria-modal": "true", "aria-label": t("shortcutsTitle"), onMouseDown: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "modal-title", children: t("shortcutsTitle") }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("dl", { className: "shortcuts", children: rows.map(([what, keys]) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { display: "contents" }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { children: what }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { children: keys })
    ] }, what)) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "modal-actions", children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { ref: okRef, type: "button", className: "modal-btn modal-btn-primary", onClick: onClose, children: t("ok") }) })
  ] }) });
}
function baseName(path) {
  if (!path) return null;
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || null;
}
function ExportMenu({
  onSaveAs,
  onExportWord,
  onExportPdf,
  onPrint
}) {
  const { t } = useI18n();
  const [open, setOpen] = reactExports.useState(false);
  const ref = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const pick = (fn) => () => {
    setOpen(false);
    fn();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bar-menu-host", ref, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        className: `bar-btn ${open ? "open" : ""}`,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        onClick: () => setOpen((v) => !v),
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "download", size: 16 }),
          t("exportMenu"),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "chevronDown", size: 14, className: "bar-caret" })
        ]
      }
    ),
    open && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bar-menu", role: "menu", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", role: "menuitem", className: "bar-menu-item", onClick: pick(onExportPdf), children: [
        t("exportPdfItem"),
        /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { children: "Ctrl+Shift+E" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", role: "menuitem", className: "bar-menu-item", onClick: pick(onExportWord), children: [
        t("exportWordItem"),
        /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { children: "Ctrl+Shift+W" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", role: "menuitem", className: "bar-menu-item", onClick: pick(onPrint), children: [
        t("printItem"),
        /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { children: "Ctrl+P" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bar-menu-divider" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", role: "menuitem", className: "bar-menu-item", onClick: pick(onSaveAs), children: [
        t("saveAsItem"),
        /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { children: "Ctrl+Shift+S" })
      ] })
    ] })
  ] });
}
function OpenControl({ onOpen, onOpenPath }) {
  const { t } = useI18n();
  const [open, setOpen] = reactExports.useState(false);
  const [recent, setRecent] = reactExports.useState([]);
  const ref = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (!open) return;
    void window.api.recentList().then(setRecent);
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const split = (p2) => {
    const i = Math.max(p2.lastIndexOf("/"), p2.lastIndexOf("\\"));
    return { name: p2.slice(i + 1), dir: p2.slice(0, i) };
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bar-menu-host bar-split", ref, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "bar-icon-btn", onClick: onOpen, title: `${t("open")} (Ctrl+O)`, "aria-label": t("open"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "folderOpen" }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        type: "button",
        className: `bar-icon-btn bar-split-caret ${open ? "open" : ""}`,
        onClick: () => setOpen((v) => !v),
        title: t("recentDocs"),
        "aria-label": t("recentDocs"),
        "aria-haspopup": "menu",
        "aria-expanded": open,
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "chevronDown", size: 14 })
      }
    ),
    open && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bar-menu bar-menu-recent", role: "menu", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bar-menu-heading", children: t("recentDocs") }),
      recent.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bar-menu-empty", children: t("noRecentDocs") }) : recent.map((p2) => {
        const { name, dir } = split(p2);
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            role: "menuitem",
            className: "bar-menu-item bar-menu-file",
            title: p2,
            onClick: () => {
              setOpen(false);
              onOpenPath(p2);
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "bar-menu-file-name", children: name }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "bar-menu-file-dir", children: /* @__PURE__ */ jsxRuntimeExports.jsx("bdi", { children: dir }) })
            ]
          },
          p2
        );
      }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bar-menu-divider" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          role: "menuitem",
          className: "bar-menu-item",
          onClick: () => {
            setOpen(false);
            onOpen();
          },
          children: [
            t("openOther"),
            /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { children: "Ctrl+O" })
          ]
        }
      ),
      recent.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          role: "menuitem",
          className: "bar-menu-item bar-menu-subtle",
          onClick: () => {
            void window.api.clearRecent();
            setRecent([]);
          },
          children: t("clearRecentDocs")
        }
      )
    ] })
  ] });
}
function AppHeader({
  projectOpen,
  onToggleProject,
  onNew,
  onOpen,
  onOpenPath,
  onSave,
  onSaveAs,
  onExportWord,
  onExportPdf,
  onPrint
}) {
  const { t } = useI18n();
  const dirty = useDocumentStore((s) => s.dirty);
  const filePath = useDocumentStore((s) => s.filePath);
  const saving2 = useTabsStore((s) => s.saving);
  const name = baseName(filePath);
  const project = useProjectStore((s) => s.project);
  const entry = project?.docs.find((d) => d.path === filePath);
  const version = !entry?.latest ? "" : dirty || entry.changedSince ? t("versionChangedSince").replace("{label}", entry.latest) : entry.latest;
  const status = saving2 ? t("statusSaving") : !filePath ? t("statusNew") : dirty ? t("statusUnsaved") : t("statusSaved");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "app-bar", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "app-id", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(AppMark, { size: 26 }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          className: `bar-icon-btn ${projectOpen ? "open" : ""}`,
          onClick: onToggleProject,
          title: t("project"),
          "aria-label": t("project"),
          "aria-expanded": projectOpen,
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "folder" })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "app-file", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "app-file-name", title: filePath ?? void 0, children: name ?? APP_NAME }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { role: "status", className: `app-file-status ${dirty ? "is-dirty" : !filePath ? "is-new" : ""}`, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "status-dot", "aria-hidden": "true" }),
          status,
          version && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "app-file-version", children: version })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "app-actions", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "bar-icon-btn", onClick: onNew, title: `${t("newDoc")} (Ctrl+N)`, "aria-label": t("newDoc"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "filePlus" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(OpenControl, { onOpen, onOpenPath }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "bar-sep" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ExportMenu, { onSaveAs, onExportWord, onExportPdf, onPrint }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          className: `bar-btn bar-btn-primary ${dirty ? "is-dirty" : ""}`,
          onClick: onSave,
          disabled: saving2,
          title: `${t("save")} (Ctrl+S)`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "save", size: 16 }),
            t("save")
          ]
        }
      )
    ] })
  ] });
}
function EditableTitle() {
  const { t } = useI18n();
  const title = useDocumentStore((s) => s.title);
  const setTitle = useDocumentStore((s) => s.setTitle);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "input",
    {
      className: "doc-title-input",
      title: t("editTitleHint"),
      "aria-label": t("documentTitle"),
      placeholder: t("titlePlaceholder"),
      value: title,
      onChange: (e) => setTitle(e.target.value),
      spellCheck: false
    }
  );
}
function TopbarLogo({ onReplace }) {
  const { t } = useI18n();
  const logo = useDocumentStore((s) => s.theme.logoDataUrl);
  const setTheme = useDocumentStore((s) => s.setTheme);
  if (!logo) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "doc-logo-wrap", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("img", { className: "doc-logo", src: logo, alt: "logo", title: t("topbarLogo"), onClick: onReplace }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        className: "doc-logo-remove",
        title: t("removeLogo"),
        onClick: () => setTheme({ logoDataUrl: "" }),
        children: "×"
      }
    )
  ] });
}
function useScrollTrail(container, items) {
  const [trail, setTrail] = reactExports.useState([]);
  const itemsRef = reactExports.useRef(items);
  itemsRef.current = items;
  const computeRef = reactExports.useRef(() => {
  });
  reactExports.useEffect(() => {
    if (!container) return;
    const compute = () => {
      const threshold = container.getBoundingClientRect().top + 90;
      let h1 = null;
      let h2 = null;
      let h3 = null;
      for (const item of itemsRef.current) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= threshold) {
          if (item.level === 1) {
            h1 = item;
            h2 = null;
            h3 = null;
          } else if (item.level === 2) {
            h2 = item;
            h3 = null;
          } else {
            h3 = item;
          }
        } else {
          break;
        }
      }
      const next = [h1, h2, h3].filter((x) => x !== null);
      setTrail(
        (prev) => prev.length === next.length && prev.every((p2, i) => p2.id === next[i].id) ? prev : next
      );
    };
    computeRef.current = compute;
    compute();
    container.addEventListener("scroll", compute, { passive: true });
    return () => container.removeEventListener("scroll", compute);
  }, [container]);
  reactExports.useEffect(() => {
    const id = requestAnimationFrame(() => computeRef.current());
    return () => cancelAnimationFrame(id);
  }, [items]);
  return trail;
}
function Breadcrumb({
  trail,
  onSelect
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "doc-breadcrumb", children: trail.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "crumb-empty" }) : trail.map((item, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "crumb", children: [
    i > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "crumb-sep", children: "›" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("a", { onClick: () => onSelect(item.id), children: item.text })
  ] }, item.id)) });
}
function Workbench() {
  const { t, lang } = useI18n();
  const theme = useDocumentStore((s) => s.theme);
  const markDirty = useDocumentStore((s) => s.markDirty);
  const setLang = useDocumentStore((s) => s.setLang);
  const dirty = useDocumentStore((s) => s.dirty);
  const docTitle = useDocumentStore((s) => s.title);
  const tabs = useTabsStore((s) => s.tabs);
  const activeId = useTabsStore((s) => s.activeId);
  const [spellcheck, setSpellcheck] = reactExports.useState(false);
  const editor = useEditor({
    extensions: buildExtensions({
      placeholder: t("bodyContentPlaceholder"),
      onImagesLost: () => {
        const d = dict();
        void showAlert({ title: d.imagesLostTitle, message: d.imagesLostMessage, ok: d.ok });
      }
    }),
    content: "",
    // Don't re-render the whole Workbench on every transaction (typing perf).
    // Components that need live editor state subscribe via useEditorState.
    shouldRerenderOnTransaction: false,
    // Spellcheck starts off; the toolbar toggle controls it (see effect below).
    editorProps: { attributes: { spellcheck: "false" } },
    onUpdate: () => {
      markDirty();
      noteEdit();
    }
  });
  reactExports.useEffect(() => {
    if (editor) editor.view.dom.setAttribute("spellcheck", String(spellcheck));
    window.api.setSpellcheck(spellcheck);
  }, [editor, spellcheck]);
  const toc = useToc(editor);
  const [contentEl, setContentEl] = reactExports.useState(null);
  const trail = useScrollTrail(contentEl, toc);
  const [showFind, setShowFind] = reactExports.useState(false);
  const [sidebarOpen, setSidebarOpen] = reactExports.useState(true);
  const [side, setSide] = reactExports.useState(null);
  const toggleSide = (which) => setSide((s) => s === which ? null : which);
  const themeOpen = side === "theme";
  const [projectOpen, setProjectOpen] = reactExports.useState(false);
  const openProject = () => {
    void chooseProject().then((ok) => ok && setProjectOpen(true));
  };
  const [showShortcuts, setShowShortcuts] = reactExports.useState(false);
  reactExports.useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "f" && !isDialogOpen()) {
        e.preventDefault();
        setShowFind(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const scrollToHeading = (id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start"
    });
  };
  const toggleLang = () => {
    const next = lang === "ko" ? "en" : "ko";
    setLang(next);
    window.api.setMenuLang(next);
  };
  const pickLogo = async () => {
    const res = await window.api.openImage();
    if (!res.canceled && res.dataUri) {
      const logo = await downscaleDataUri(res.dataUri, MAX_LOGO_WIDTH);
      useDocumentStore.getState().setTheme({ logoDataUrl: logo });
    }
  };
  const saveActive = (as = false) => {
    if (editor) void saveTab(editor, useTabsStore.getState().activeId, as);
  };
  const history = (command) => {
    if (document.activeElement instanceof HTMLInputElement) document.execCommand(command);
    else editor?.commands[command]();
  };
  reactExports.useEffect(() => {
    if (!editor) return;
    const handlers = {
      new: () => newTab(editor),
      open: () => void openTab(editor),
      save: () => saveActive(),
      saveAs: () => saveActive(true),
      exportWord: () => void exportWordDocument(editor),
      exportPdf: () => void exportPdfDocument(editor),
      print: () => void printCurrentDocument(editor),
      find: () => setShowFind(true),
      toggleLang,
      toggleSpellcheck: () => setSpellcheck((v) => !v),
      undo: () => history("undo"),
      redo: () => history("redo"),
      closeTab: () => void closeTab(editor, useTabsStore.getState().activeId),
      nextTab: () => cycleTab(editor, 1),
      prevTab: () => cycleTab(editor, -1),
      shortcuts: () => setShowShortcuts(true),
      openProject,
      versions: () => toggleSide("versions")
    };
    const off = window.api.onMenuAction((action) => {
      if (isDialogOpen() && action !== "toggleSpellcheck") return;
      handlers[action]?.();
    });
    return off;
  }, [editor, lang]);
  reactExports.useEffect(() => {
    if (!editor) return;
    const onDragOver = (e) => {
      if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
    };
    const onDrop = (e) => {
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length === 0) return;
      const docs = files.filter((f) => /\.html?$/i.test(f.name));
      if (docs.length > 0 || !e.defaultPrevented) e.preventDefault();
      void (async () => {
        for (const f of docs) {
          const res = await window.api.openDroppedFile(f);
          if (res.error === "NOPATH") await openTab(editor, { path: null, contents: await f.text() });
          else await openTab(editor, res);
        }
      })();
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
    };
  }, [editor]);
  reactExports.useEffect(() => {
    if (!editor) return;
    initTabs(editor);
    let off = () => {
    };
    void maybeRestoreRecovery(editor).then(() => {
      off = window.api.onOpenFromOS((res) => void openTab(editor, res));
      window.api.rendererReady();
    });
    return () => off();
  }, [editor]);
  reactExports.useEffect(() => {
    void refreshProject().then(() => useProjectStore.getState().project && setProjectOpen(true));
    const onFocus = () => void refreshProject();
    window.addEventListener("focus", onFocus);
    const off = window.api.onProjectChanged((error) => {
      void refreshProject();
      if (error) void alertFailure(dict().versionAutoFailed, error);
    });
    return () => {
      window.removeEventListener("focus", onFocus);
      off();
    };
  }, []);
  reactExports.useEffect(() => {
    if (!projectOpen || !side || window.innerWidth >= 1500) return;
    let was = true;
    setSidebarOpen((open) => (was = open, false));
    return () => setSidebarOpen((open) => open || was);
  }, [projectOpen, side !== null]);
  reactExports.useEffect(() => {
    if (!editor) return;
    const timer = setInterval(() => autosaveRecovery(editor), 2e3);
    return () => clearInterval(timer);
  }, [editor]);
  reactExports.useEffect(() => {
    const unsaved = dirty || anyTabDirty();
    window.api.setDirty(unsaved);
    document.title = `${unsaved ? "• " : ""}${docTitle || t("untitled")} — ${APP_NAME}`;
  }, [dirty, docTitle, tabs, activeId, lang]);
  reactExports.useEffect(() => {
    if (!editor) return;
    return window.api.onSaveForClose(() => {
      void saveAllTabs(editor).then(
        (saved) => window.api.saveForCloseResult(saved),
        () => window.api.saveForCloseResult(false)
      );
    });
  }, [editor, activeId]);
  if (!editor) return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "loading", children: "Loading…" });
  const openPath = (p2) => void window.api.openRecent(p2).then((res) => openTab(editor, res));
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "app", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      AppHeader,
      {
        projectOpen,
        onToggleProject: () => setProjectOpen((v) => !v),
        onNew: () => newTab(editor),
        onOpen: () => void openTab(editor),
        onOpenPath: openPath,
        onSave: () => saveActive(),
        onSaveAs: () => saveActive(true),
        onExportWord: () => void exportWordDocument(editor),
        onExportPdf: () => void exportPdfDocument(editor),
        onPrint: () => void printCurrentDocument(editor)
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(UpdateBar, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      TabBar,
      {
        onSelect: (id) => activateTab(editor, id),
        onClose: (id) => void closeTab(editor, id),
        onNew: () => newTab(editor)
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      Toolbar,
      {
        editor,
        themeOpen,
        onToggleTheme: () => toggleSide("theme"),
        versionsOpen: side === "versions",
        onToggleVersions: () => toggleSide("versions"),
        onFind: () => setShowFind(true)
      }
    ),
    showShortcuts && /* @__PURE__ */ jsxRuntimeExports.jsx(ShortcutsDialog, { onClose: () => setShowShortcuts(false) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(TableContextMenu, { editor }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ImageMenu, { editor }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `app-body ${side ? `${side}-open` : ""}`, children: [
      projectOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(ProjectPanel, { onOpenDoc: (p2) => void openProjectDoc(editor, p2), onClose: () => setProjectOpen(false) }),
      showFind && /* @__PURE__ */ jsxRuntimeExports.jsx(FindReplaceBar, { editor, onClose: () => setShowFind(false) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `doc-root ${sidebarOpen ? "" : "sidebar-collapsed"}`, style: themeToStyle(theme), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "doc-topbar", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TopbarLogo, { onReplace: () => void pickLogo() }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "doc-topbar-title", children: /* @__PURE__ */ jsxRuntimeExports.jsx(EditableTitle, {}) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "doc-layout", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            TocSidebar,
            {
              items: toc,
              activeId: trail[trail.length - 1]?.id,
              onSelect: scrollToHeading,
              collapsed: !sidebarOpen,
              onToggle: () => setSidebarOpen((v) => !v)
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "doc-main", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Breadcrumb, { trail, onSelect: scrollToHeading }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("main", { className: "doc-content", ref: setContentEl, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(EditorContent, { editor }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(StartPanel, { editor, onOpen: () => void openTab(editor), onOpenPath: openPath, onProject: openProject })
            ] })
          ] })
        ] })
      ] }),
      themeOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(ThemePanel, { onClose: () => setSide(null) }),
      side === "versions" && /* @__PURE__ */ jsxRuntimeExports.jsx(VersionPanel, { editor, onClose: () => setSide(null) })
    ] })
  ] });
}
function App() {
  const lang = useDocumentStore((s) => s.lang);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(I18nProvider, { lang, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(ErrorBoundary, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Workbench, {}) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DialogHost, {})
  ] });
}
ReactDOM.createRoot(document.getElementById("root")).render(/* @__PURE__ */ jsxRuntimeExports.jsx(App, {}));
export {
  cssSafeTheme as c,
  defaultTheme as d
};
