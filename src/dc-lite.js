// dc-lite: renderiza as telas .dc.html do protótipo com React puro.
// Cada tela tem um template (<x-dc>) com {{buracos}}, <sc-if> e <sc-for>,
// e um script com `class Component extends DCLogic`.
import React from 'react';

const h = React.createElement;

export class DCLogic extends React.Component {
  renderVals() { return {}; }
  render() { return this.__tpl(this.renderVals() || {}); }
}

// ---------- buracos {{ caminho }} ----------
const HOLE = /\{\{\s*([^}]*?)\s*\}\}/g;
const WHOLE = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;

function literal(p) {
  if (p === 'true') return { v: true };
  if (p === 'false') return { v: false };
  if (p === 'null') return { v: null };
  if (p === 'undefined') return { v: undefined };
  if (/^-?\d+(\.\d+)?$/.test(p)) return { v: Number(p) };
  if (/^(['"]).*\1$/.test(p)) return { v: p.slice(1, -1) };
  return null;
}

function getter(path) {
  const lit = literal(path);
  if (lit) return () => lit.v;
  const parts = path.split('.');
  const head = parts[0];
  const rest = parts.slice(1);
  return (scope) => {
    let v = scope[head];
    for (const k of rest) { if (v == null) return undefined; v = v[k]; }
    return v;
  };
}

function compileValue(raw) {
  const m = WHOLE.exec(raw);
  if (m) return getter(m[1]);
  if (!raw.includes('{{')) return () => raw;
  const pieces = [];
  let last = 0;
  raw.replace(HOLE, (all, p, i) => {
    if (i > last) { const s = raw.slice(last, i); pieces.push(() => s); }
    pieces.push(getter(p));
    last = i + all.length;
    return all;
  });
  if (last < raw.length) { const s = raw.slice(last); pieces.push(() => s); }
  return (scope) => pieces.map((f) => { const v = f(scope); return v == null || v === false ? '' : String(v); }).join('');
}

// ---------- atributos ----------
const ATTR_MAP = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly',
  maxlength: 'maxLength', minlength: 'minLength', autocomplete: 'autoComplete',
  autofocus: 'autoFocus', spellcheck: 'spellCheck', crossorigin: 'crossOrigin',
  colspan: 'colSpan', rowspan: 'rowSpan', enctype: 'encType', novalidate: 'noValidate',
  inputmode: 'inputMode', contenteditable: 'contentEditable', srcset: 'srcSet',
  playsinline: 'playsInline', autoplay: 'autoPlay', frameborder: 'frameBorder', referrerpolicy: 'referrerPolicy',
  enterkeyhint: 'enterKeyHint', 'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace',
  accesskey: 'accessKey', datetime: 'dateTime', usemap: 'useMap',
};
const BOOL = new Set(['disabled', 'checked', 'required', 'readOnly', 'autoFocus', 'multiple', 'hidden', 'noValidate', 'playsInline', 'muted', 'autoPlay', 'loop', 'controls', 'open']);
const EVENTS = {};
['Click', 'DoubleClick', 'Submit', 'Change', 'Input', 'Focus', 'Blur', 'KeyDown', 'KeyUp', 'KeyPress',
  'MouseDown', 'MouseUp', 'MouseEnter', 'MouseLeave', 'MouseMove', 'MouseOver', 'MouseOut',
  'PointerDown', 'PointerUp', 'PointerMove', 'PointerEnter', 'PointerLeave', 'PointerCancel',
  'TouchStart', 'TouchEnd', 'TouchMove', 'Wheel', 'Scroll', 'ContextMenu', 'DragStart', 'DragOver',
  'DragEnter', 'DragLeave', 'Drop', 'DragEnd', 'Load', 'Error', 'AnimationEnd', 'TransitionEnd',
  'Paste', 'Copy', 'Cut', 'Reset', 'Invalid', 'Select'].forEach((e) => { EVENTS['on' + e.toLowerCase()] = 'on' + e; });
EVENTS.ondblclick = 'onDoubleClick';

function camel(s) { return s.replace(/-([a-z])/g, (_, c) => c.toUpperCase()); }

function propName(name) {
  if (EVENTS[name]) return EVENTS[name];
  if (ATTR_MAP[name]) return ATTR_MAP[name];
  if (name.startsWith('aria-') || name.startsWith('data-')) return name;
  if (name.includes('-')) return camel(name);
  return name;
}

// "a: b; c: url(x;y)" -> { a: 'b', c: 'url(x;y)' }
function parseStyle(str) {
  const out = {};
  if (!str) return out;
  let depth = 0, quote = '', buf = '';
  const decls = [];
  for (const ch of str) {
    if (quote) { if (ch === quote) quote = ''; buf += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; buf += ch; continue; }
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ';' && depth === 0) { decls.push(buf); buf = ''; continue; }
    buf += ch;
  }
  decls.push(buf);
  for (const d of decls) {
    const i = d.indexOf(':');
    if (i < 0) continue;
    const k = d.slice(0, i).trim();
    let v = d.slice(i + 1).trim().replace(/\s*!important\s*$/, '');
    if (!k) continue;
    out[k.startsWith('--') ? k : camel(k.replace(/^-ms-/, 'ms-'))] = v;
  }
  return out;
}

function styleOf(v) {
  if (v == null || v === false || v === '') return undefined;
  if (typeof v === 'object') return v;
  return parseStyle(String(v));
}

// ---------- compilação do template ----------
function compileChildren(nodes) {
  const fns = [];
  for (const n of nodes) {
    const f = compileNode(n);
    if (f) fns.push(f);
  }
  if (fns.length === 0) return () => null;
  if (fns.length === 1) return fns[0];
  return (scope) => fns.map((f, i) => {
    const r = f(scope);
    return r != null && typeof r === 'object' && !Array.isArray(r) && r.key == null ? React.cloneElement(r, { key: i }) : (Array.isArray(r) ? h(React.Fragment, { key: i }, r) : r);
  });
}

function compileNode(node) {
  if (node.nodeType === 3) {
    const t = node.nodeValue;
    if (!t.trim()) return t.includes('\n') ? null : () => t;
    if (!t.includes('{{')) return () => t;
    return compileValue(t);
  }
  if (node.nodeType !== 1) return null;
  const tag = node.localName;

  if (tag === 'sc-if') {
    const cond = compileValue(node.getAttribute('value') || '');
    const body = compileChildren(node.childNodes);
    return (scope) => (cond(scope) ? body(scope) : null);
  }
  if (tag === 'sc-for') {
    const list = compileValue(node.getAttribute('list') || '');
    const as = node.getAttribute('as') || 'item';
    const body = compileChildren(node.childNodes);
    return (scope) => {
      const xs = list(scope);
      if (!xs || !xs.length) return null;
      return Array.from(xs).map((item, i) => {
        const s = Object.create(scope);
        s[as] = item; s.$index = i;
        const key = item && typeof item === 'object' && (item.id != null || item.key != null) ? String(item.key ?? item.id) + ':' + i : i;
        return h(React.Fragment, { key }, body(s));
      });
    };
  }

  const attrs = [];
  let hasValue = false, hasChecked = false;
  for (const a of Array.from(node.attributes)) {
    const raw = a.name;
    if (raw.startsWith('hint-')) continue;
    const name = propName(raw);
    const val = a.value;
    const isHole = val.includes('{{');
    if (name.startsWith('on') && EVENTS[raw] && !isHole) continue; // nunca rodar JS de texto
    if (name === 'value') hasValue = true;
    if (name === 'checked') hasChecked = true;
    if (name === 'selected' && !isHole) continue;
    attrs.push({ name, raw, isHole, get: compileValue(val), literal: val });
  }

  let kids;
  if (tag === 'textarea') {
    const txt = node.textContent;
    if (!hasValue && txt) attrs.push({ name: 'defaultValue', isHole: txt.includes('{{'), get: compileValue(txt), literal: txt });
    kids = () => null;
  } else {
    kids = compileChildren(node.childNodes);
  }

  return (scope) => {
    const props = {};
    for (const a of attrs) {
      let v = a.get(scope);
      if (a.name === 'style') { v = styleOf(v); if (v) props.style = v; continue; }
      if (!a.isHole) {
        if (BOOL.has(a.name)) v = true;
        else if (a.name === 'value' && (tag === 'input' || tag === 'select')) { props.defaultValue = v; continue; }
        else if (a.name === 'checked') { props.defaultChecked = true; continue; }
      }
      props[a.name] = v;
    }
    if (hasValue && props.value !== undefined && !props.onChange && !props.onInput && (tag === 'input' || tag === 'select' || tag === 'textarea')) props.readOnly = props.readOnly ?? true;
    if (hasChecked && props.checked !== undefined && !props.onChange && !props.onClick) props.readOnly = true;
    const c = kids(scope);
    return c == null ? h(tag, props) : h(tag, props, c);
  };
}

// ---------- carregar uma tela ----------
export async function loadScreen(url) {
  // no-cache: o GitHub Pages guarda arquivos por 10 min; assim a tela nova aparece num F5 normal.
  const text = await (await fetch(url, { cache: 'no-cache' })).text();
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const root = doc.querySelector('x-dc');
  if (!root) throw new Error('Tela sem <x-dc>: ' + url);

  const title = doc.querySelector('title');
  if (title) document.title = title.textContent;

  const helmet = root.querySelector(':scope > helmet');
  if (helmet) {
    for (const el of Array.from(helmet.children)) {
      const copy = document.createElement(el.localName);
      for (const a of Array.from(el.attributes)) copy.setAttribute(a.name, a.value);
      copy.textContent = el.textContent;
      document.head.appendChild(copy);
    }
    helmet.remove();
  }
  const render = compileChildren(root.childNodes);

  const scriptEl = doc.querySelector('script[data-dc-script]');
  let Component;
  if (scriptEl) {
    // eslint-disable-next-line no-new-func
    Component = new Function('DCLogic', 'React', scriptEl.textContent + '\n;return Component;')(DCLogic, React);
  } else {
    Component = class extends DCLogic {};
  }
  Component.prototype.__tpl = render;
  return Component;
}
