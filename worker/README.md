# ☁️ Puente de Cortesía (Cloudflare Workers) — Noruf_Labs

Este Worker opcional permite ofrecer **10 lecturas gratuitas con IA (`gpt-4o-mini`) por visitante** sin exponer nunca tu `OPENAI_API_KEY` en el navegador.

## Activación en 4 pasos

1. **Crea el Worker en Cloudflare (plan gratuito):**
   - Entra en [dash.cloudflare.com](https://dash.cloudflare.com/) → **Workers & Pages** → **Create Worker**.
   - Pega el contenido de `worker/cloudflare-worker.js` y pulsa **Deploy**.

2. **Añade tu clave como Secret:**
   - En el panel del Worker ve a **Settings → Variables and Secrets → Add**.
   - Crea un **Secret** llamado `OPENAI_API_KEY` con tu clave de OpenAI.
   - *(Opcional)* Añade `ALLOWED_ORIGIN` con valor `https://norbertouf.github.io` para restringir el origen.

3. ***(Opcional recomendado)* Persistencia del contador entre nodos:**
   - Crea un **KV Namespace** en Cloudflare y vincúlalo al Worker con el nombre `COURTESY_KV` para que el límite de 10 lecturas por IP sea exacto en toda la red global.

4. **Conecta la URL en el proyecto:**
   - Copia la URL pública de tu Worker (ej. `https://oraculo-courtesy.tu-usuario.workers.dev`).
   - Configúrala como variable de entorno `VITE_COURTESY_WORKER_URL` en tu `.env.local` o en **GitHub → Settings → Secrets and variables → Actions → Variables** para que se inyecte automáticamente al compilar en GitHub Pages.

> Mientras `VITE_COURTESY_WORKER_URL` no esté definida, la app mantiene intacto el flujo actual (Motor Local Gratuito + BYOK) sin ningún error.
