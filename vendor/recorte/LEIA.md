# Recorte automático

Tira o fundo da foto do personagem direto no navegador, sem servidor e sem conta.

- Biblioteca: `@imgly/background-removal` 1.7.0 (licença AGPL-3.0), código em https://github.com/imgly/background-removal-js
- Motor: `onnxruntime-web` 1.21.0 (licença MIT), https://github.com/microsoft/onnxruntime
- Modelo: `isnet_fp16` (o `isnet_quint8` também está aqui), copiado de `@imgly/background-removal-data` 1.7.0

Os arquivos com nome de hash são pedaços do modelo e do motor, listados em `resources.json`.
Na primeira vez que alguém usa o recorte, o navegador baixa uns 95 MB; depois fica no cache.
O código do QSMP é público neste repositório, como a AGPL pede.
