import React from 'react';
import { createRoot } from 'react-dom/client';
import { loadScreen } from './dc-lite.js';
import './rede.js';
import './pistas.js';
import './voz.js';
import './trilha.js';
import './atmosfera.js';
import './recorte.js';
import './cinematic.js';
import './capa.js';
import './preparo.js';
import './mesa.js';
import './celular.js';
import './loja.js';
import './guia.js';
import './espaco.js';
import './volta.js';
import './backup.js';
import './personagem.js';
import './livros.js';
import './efeitos.js';
import './editor-ficha.js';
import './oraculo.js';

// Link de convite: .../qsmp/#c=QSMP-XXXX guarda o código para depois do login.
const m = /[#&]c=(QSMP-[A-Z0-9]{4})/i.exec(location.hash);
if (m) {
  try { sessionStorage.setItem('qsmp.convite', m[1].toUpperCase()); } catch (e) {}
  history.replaceState(null, '', location.pathname + location.search);
}

const root = createRoot(document.getElementById('root'));

loadScreen(new URL('./telas/Main.dc.html', import.meta.url))
  .then((Main) => root.render(React.createElement(Main, {})))
  .catch((err) => {
    console.error(err);
    document.getElementById('root').textContent = 'Não foi possível abrir o QSMP: ' + err.message;
  });
