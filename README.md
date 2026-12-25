# MAISON · Private Game Club

Clube de jogos online com salas privadas (código de convite), jogadores virtuais, arenas ao vivo e arcade.
Servidor Node.js **sem dependências externas** (HTTP + WebSocket próprio).

> **Leia o `LEIA-ME.md`**: ele documenta tudo o que foi desenvolvido, a arquitetura, os protocolos e as decisões — é a "memória" do projeto.

## Rodar
```
node server.js     # http://localhost:3000
npm test           # regras (partidas simuladas com CPU) + API + salas ao vivo (WebSocket)
```
Requer Node 18+. Publicação: Render (`render.yaml` já configurado; start = `node server.js`).
