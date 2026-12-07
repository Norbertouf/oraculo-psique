# 🔮 Oráculo de la Psique v2.0

**Inteligencia Arquetípica y Tarot Evolutivo** · **Noruf_Labs**

Aplicación web estática (*Single Page Application*), móvil-first y **100 % privada en el navegador**, diseñada para funcionar sin servidores ni claves API mediante un motor heurístico local, con soporte opcional **BYOK** (*Bring Your Own Key*) para Google Gemini, OpenAI, Groq, Anthropic, DeepSeek y Mistral.

> ⚠️ **Advertencia de honestidad:** El tarot no es una ciencia demostrada. Considéralo una herramienta de entretenimiento introspectivo y reflexión simbólica.

---

## ✨ Características Principales

- **100 % Offline y Privado (0 €):** Motor heurístico local con los **22 Arcanos Mayores** (`0` al `21`) redactados en prosa literaria con enfoque dual:
  - 🧠 **Psicología Junguiana:** Espejo interno, análisis directo de bloqueos subconscientes y cero complacencia.
  - ✨ **Tradición Mística:** Lectura simbólica clásica, tendencias y augurio tradicional.
- **Tres Disposiciones de Tirada:**
  - **Espejo Directo (1 Carta):** Eje Central para una respuesta inmediata.
  - **Evolución Cruda (3 Cartas):** Origen / Bloqueo → Realidad Presente → Desenlace Potencial.
  - **La Decisión (5 Cartas · Dos Caminos):** Situación Actual arriba y dos ramas paralelas (**Camino A** y **Camino B**, cada una con Desarrollo y Desenlace) para contrastar dos opciones.
- **Jerarquía Protagonista + Debate en Grupo:** Veredicto tajante arriba del todo (`SÍ · CAMINO ABIERTO`, `NO · FRENO ACTIVO` o `SÍ, CON ESTA CONDICIÓN` en ≤ 15 palabras), seguido de las 22 cartas ilustradas en WebP optimizado (con respaldo SVG), relato en 3 bloques (*La Escena*, *La Verdad Incómoda / El Giro*, *El Cierre*) y una pregunta provocadora final para comentar en la mesa.
- **Barajado Criptográfico Real:** Basado en `crypto.getRandomValues` con *rejection sampling* (sin sesgo de módulo) y 25 % de probabilidad de cartas invertidas cuando está habilitado.
- **Modo IA Opcional (BYOK) con 6 Proveedores y Selector de Modelos:** Adaptadores directos desde navegador (`fetch`) con claves guardadas solo en `sessionStorage` por defecto, *fallback* automático al motor local ante cualquier fallo y selector de modelo que preselecciona siempre la opción más económica por defecto:
  - **Google Gemini:** `gemini-3.5-flash-lite` *(Gratis / Más barato)* · `gemini-3.5-flash`
  - **OpenAI:** `gpt-4o-mini` *(Más barato)* · `gpt-4o`
  - **Groq:** `llama-3.1-8b-instant` *(Gratis / Más barato)* · `llama-3.3-70b-versatile`
  - **Anthropic (Claude 3.5):** `claude-3-5-haiku-latest` *(Más barato)* · `claude-3-5-sonnet-latest`
  - **DeepSeek:** `deepseek-chat` *(Más barato)* · `deepseek-reasoner`
  - **Mistral:** `mistral-small-latest` *(Más barato)* · `mistral-large-latest`
- **Diario Privado y Exportación:** Historial cronológico en `localStorage`, descarga directa en Markdown (`.md`) mediante `Blob` nativo e impresión limpia a PDF mediante `@media print`.

---

## 🏆 Certificación de Excelencia Técnica (Google Lighthouse)

Auditoría oficial **Mobile-First** realizada el **7 de diciembre de 2026** sobre producción:

| Categoría | Puntuación | Estado |
| :--- | :---: | :---: |
| **Rendimiento** | **99 / 100** | 🟢 Excelente |
| **Accesibilidad** | **100 / 100** | 🟢 Perfecto |
| **Prácticas Recomendadas** | **100 / 100** | 🟢 Perfecto |
| **SEO** | **100 / 100** | 🟢 Perfecto |
| **Calificación Global** | **399 / 400 (Nota 9,975 / 10)** | **✦ Estándar Premium Plus** |

---

## 🛠️ Desarrollo Local

```bash
npm install
npm run dev      # Servidor de desarrollo
npm test         # Tests unitarios (Vitest)
npm run build    # Compilación estática en dist/
```

---

## 🚀 Despliegue Automático en GitHub Pages

Este repositorio incluye el flujo oficial en `.github/workflows/deploy.yml`. Cada `git push` a la rama `main` ejecuta los tests, compila `dist/` y publica automáticamente en **GitHub Pages** (asegúrate de activar **Settings → Pages → Source: GitHub Actions** en el repositorio).

---

## 👤 Autoría

- **Laboratorio:** `Noruf_Labs`
- **Autor:** Norberto Urrea Falla (`norbertouf@gmail.com`)

---

## ⚖️ Autoría y Derechos de Autor

© 2026 Norberto Urrea Falla · Noruf_Labs. Todos los derechos reservados.

El código fuente, la arquitectura, los textos interpretativos, el diseño visual y los activos originales de Oráculo de la Psique se publican únicamente con fines de demostración, transparencia técnica y auditoría pública. Queda prohibida su reproducción total o parcial, redistribución, modificación o uso comercial sin autorización expresa por escrito de su autor.
