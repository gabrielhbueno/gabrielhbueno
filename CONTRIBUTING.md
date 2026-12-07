# Desenvolvimento

Requisitos: Node.js 20 ou superior e npm.

```sh
npm ci
npx playwright install chromium
npm test
```

O conteúdo editorial fica em `templates/readme.md`, as músicas em
`content/music.json` e as imagens em `assets/`. Edite essas fontes e execute
`npm run build`: o comando atualiza `README.md` e produz a prévia em `dist/`.

`scripts/build.mjs` transforma conteúdo em apresentação. Os testes E2E abrem
a prévia no Chromium e verificam imagens, links das músicas, troca de tema
e largura em desktop e celular. As capturas ficam em `test-results/`.
O workflow também verifica se o README publicado corresponde às fontes.

Os links levam aos serviços de música; o perfil não incorpora reprodução de áudio.

Use Conventional Commits, por exemplo `feat(profile): add a featured project`
ou `fix(preview): prevent mobile overflow`.
