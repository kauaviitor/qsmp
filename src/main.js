import React from 'react';
import { createRoot } from 'react-dom/client';
import { loadScreen } from './dc-lite.js';

const root = createRoot(document.getElementById('root'));

loadScreen(new URL('./telas/Main.dc.html', import.meta.url))
  .then((Main) => root.render(React.createElement(Main, {})))
  .catch((err) => {
    console.error(err);
    document.getElementById('root').textContent = 'Não foi possível abrir o QSMP: ' + err.message;
  });
