// Janelas e avisos simples, por cima de qualquer tela do site (a volta para a sessão, o backup e o armazenamento cheio usam).
export function el(tag, o = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(o)) if (k in e && k !== 'style') e[k] = v; else e.setAttribute(k, v);
  e.append(...filhos.filter((f) => f != null && f !== false));
  return e;
}
const FONTE = 'font-family:Inter,system-ui,sans-serif;';
const BOTAO = FONTE + 'min-height:44px;padding:0 16px;border-radius:10px;font-size:14px;cursor:pointer;';
export const botao = (texto, onclick, forte) => el('button', { type: 'button', onclick, style: BOTAO + (forte ? 'border:0;background:#EDEDED;color:#0A0A0A;font-weight:600' : 'border:1px solid #2A2A2A;background:transparent;color:#D4D4D4') }, texto);
export const texto = (t, fraco) => el('p', { style: FONTE + 'margin:0;line-height:1.5;font-size:' + (fraco ? '12.5px;color:#8F8F8F' : '14px;color:#BDBDBD') }, t);
export const linha = (...b) => el('div', { style: 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:6px' }, ...b);

// janela no meio da tela. fechar() tira; com aoEsc, a tecla Esc também fecha
export function janela(titulo, corpo, aoEsc) {
  const antes = document.activeElement;
  const cx = el('div', { role: 'dialog', tabIndex: -1, 'aria-modal': 'true', 'aria-label': titulo, style: 'width:400px;max-width:100%;max-height:100%;overflow:auto;box-sizing:border-box;padding:26px;border-radius:14px;background:#111111;border:1px solid #232323;display:flex;flex-direction:column;gap:12px;outline:none' },
    el('h2', { style: "margin:0;font-family:Caveat,'Segoe Print',cursive;font-size:32px;font-weight:700;color:#EDEDED;transform:rotate(-1.5deg);transform-origin:left" }, titulo), ...corpo);
  const fundo = el('div', { className: 'qsmp-janela', style: 'position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box' }, cx);
  const tecla = (e) => {
    if (e.key === 'Escape' && aoEsc) { e.stopPropagation(); aoEsc(); return; }
    if (e.key !== 'Tab') return;
    const f = [...cx.querySelectorAll('button:not([disabled]),input,textarea,select')], i = f.indexOf(document.activeElement);
    if (!f.length) return;
    if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  };
  fundo.addEventListener('keydown', tecla);
  document.body.appendChild(fundo); cx.focus();
  return { corpo: cx, fechar() { fundo.remove(); if (antes && antes.isConnected && antes.focus) antes.focus(); } };
}

// faixa pequena no alto da tela, com botões
export function faixa(id, msg, botoes, papel) {
  let f = document.getElementById(id); if (f) f.remove();
  f = el('div', { id, role: papel || 'status', style: FONTE + 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483050;max-width:min(620px,calc(100vw - 28px));box-sizing:border-box;padding:10px 12px 10px 18px;border:1px solid #3A3A3A;border-radius:14px;background:#161616;color:#EDEDED;font-size:13.5px;line-height:1.45;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;box-shadow:0 10px 40px rgba(0,0,0,.6)' },
    el('span', { style: 'flex:1 1 220px' }, msg), ...(botoes || []));
  document.body.appendChild(f);
  return f;
}
