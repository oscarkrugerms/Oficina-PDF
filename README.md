# Oficina PDF

Ferramentas em português para trabalhar com PDFs no navegador. Os documentos são processados no dispositivo, sem envio a um servidor. A aplicação não salva o conteúdo dos documentos no cache offline.

## Versão 0.1.0

- **Imagens para PDF** reúne JPG, PNG e WebP em páginas A4 com orientação automática. As imagens são convertidas para JPEG com fundo branco e lado maior de até 3508 pixels. Use a seta para alterar a ordem.
- **Comprimir PDF** oferece três níveis de compressão com perdas para digitalizações. Cada página vira uma imagem JPEG. A cópia perde texto pesquisável, links, assinaturas digitais e campos interativos. Confira a legibilidade. O download só começa se houver redução.

- **PDF para Markdown** gera um arquivo .md com uma seção para cada página e prévia antes do download. Páginas sem texto extraível recebem um aviso.
- **Unir PDFs** combina dois ou mais documentos. Use a seta para subir um arquivo na lista.
- **Extrair páginas** aceita intervalos e páginas avulsas. Por exemplo, `4, 1-2` exporta as páginas 4, 1 e 2 nessa ordem. Repetições são ignoradas.

Guarde os originais. PDFs gerados podem perder assinaturas digitais e formulários. A numeração do Markdown segue a posição no PDF e pode divergir dos números impressos nos autos. Confira a ordem do texto, as tabelas e as imagens no original. O texto extraído pode conter marcação e links do documento de origem. Use um visualizador seguro. Ainda não há OCR nem suporte a PDFs com senha.

## Desenvolvimento

Use Node.js 24 e npm.

```sh
npm ci
npm test
npm run dev
```

Para testar a versão de produção, execute `npm run build` e depois `npx vite preview`. A pasta dist pode ser servida em hospedagem estática por HTTPS. Para testar o uso offline, abra a aplicação uma vez com conexão, aguarde a ativação do service worker e recarregue sem rede. O modo de desenvolvimento não ativa o cache offline.

A interface usa React, TypeScript e Tailwind CSS. A lógica de documentos está em src/pdf.ts, com pdf-lib para cópia de páginas e PDF.js para extração de texto.

## Próximas etapas propostas

OCR em português, compressão com tamanho-alvo e divisão por limite de arquivo para peticionamento.

## Licença

[MIT](LICENSE)
