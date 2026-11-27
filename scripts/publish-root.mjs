import { cp, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const projectRoot = resolve(import.meta.dirname, '..')
const dist = resolve(projectRoot, 'dist')
const rootAssets = resolve(projectRoot, 'assets')
const sistemaDir = resolve(projectRoot, 'sistema')

// Loja pública na raiz: https://finessejoiass.com.br/
await cp(resolve(dist, 'index.html'), resolve(projectRoot, 'index.html'))

// Sistema interno em /sistema/: https://finessejoiass.com.br/sistema/
await mkdir(sistemaDir, { recursive: true })
await cp(resolve(dist, 'sistema', 'index.html'), resolve(sistemaDir, 'index.html'))

await mkdir(rootAssets, { recursive: true })
await cp(resolve(dist, 'assets'), rootAssets, { recursive: true, force: true })

// Compatibilidade: links antigos (/painel.html), inclusive os de e-mail de login e
// recuperação de senha, seguem para /sistema/ preservando query string e fragmento (#).
await writeFile(
  resolve(projectRoot, 'painel.html'),
  `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Redirecionando…</title>
    <script>location.replace('sistema/' + location.search + location.hash)</script>
    <noscript><meta http-equiv="refresh" content="0; url=sistema/" /></noscript>
  </head>
  <body>
    <p>Redirecionando para o <a href="sistema/">sistema</a>…</p>
  </body>
</html>
`,
)
