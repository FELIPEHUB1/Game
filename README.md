# Survival – Fase 1 (base do mundo)

## Rodar no Termux
```bash
pkg install -y nodejs git unzip
cd ~/survival-game
npm install
npm run dev
```
Abra http://localhost:5173 no Chrome.

## GitHub
```bash
git init -b main
git add . && git commit -m "Fase 1"
git remote add origin https://github.com/SEU_USUARIO/survival-game.git
git push -u origin main
```

## Texturas PBR (opcional)
Coloque `color.jpg`, `normal.jpg` (OpenGL) e `roughness.jpg` em `public/textures/<nome>/`.
Fontes grátis: ambientCG, Poly Haven (1K, JPG).

## Ajustes de desempenho
- `MAX_DPR` em `src/main.js` (1.25 se esquentar)
- `RADIUS` em `src/world/ChunkManager.js` (5 para menos chunks)
- `mapSize` da sombra em `src/systems/DayNight.js` (1024)
