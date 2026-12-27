# FotoVenta IA 🇦🇷

Estudio fotográfico con Inteligencia Artificial + Creador de Flyers Publicitarios Exprés Sin IA + PWA Instalable, pensado para emprendedores, comercios y vendedores de **Mercado Libre, Instagram y WhatsApp en Argentina**, cobrando en pesos argentinos (ARS) con **Mercado Pago Checkout Pro**.

---

## Funcionalidades principales

1. **Estudio de Fotos de Producto con IA (`/estudio-ia`)**
   - Pipeline automático en **fal.ai**:
     1. Recorte de fondo con `fal-ai/birefnet/v2`.
     2. Integración en escena en 1 clic (sin escribir prompts):
        - **Fondo Blanco Mercado Libre (`1200×1200 px`)**: `#FFFFFF` puro + sombra de contacto suave abajo, listo para publicar sin rechazos.
        - **Estudio Minimalista**: mármol / madera clara con luz de estudio profesional (`fal-ai/bria/product-shot`, configurable a `fal-ai/iclight-v2` o `fal-ai/flux/dev/image-to-image`).
        - **Gastronomía / Delivery**: mesa rústica cálida con luz apetitosa.
        - **Lifestyle / Urbano**: escena moderna para ropa, zapatillas, accesorios o tecnología.
   - Formatos de salida: **Cuadrado `1:1` (1200×1200)** y **Vertical `9:16` (1080×1920)**.
   - Comparador interactivo **Antes / Después**, descarga directa y botón **«Armar Flyer con esta foto»**.

2. **Creador de Flyers Publicitarios Exprés Sin IA (`/flyers` — costo $0 de API)**
   - Renderizado 100% en el navegador con **HTML5 Canvas** (`1080×1080` y `1080×1920`).
   - 4 plantillas listas para vender: **Oferta Roja/Amarilla**, **Minimalista Premium**, **Gastronómica Oscura** y **Liquidación / 2x1**.
   - Título, subtítulo, precio gigante en pesos ARS, precio anterior tachado, etiqueta promocional y WhatsApp / `@instagram`.
   - **3 descargas PNG gratuitas sin pedir email**, y **Flyers ilimitados** incluidos con cualquier pack.

3. **Créditos, Prueba Gratuita Blindada y Mercado Pago (`/precios`)**
   - **Ingreso sin registro ni contraseñas** + botón **«Ya compré / Recuperar créditos»** para sincronizar celular y PC por email.
   - **1 Prueba Gratuita de Foto IA con descarga directa incluida**, protegida contra abuso en Supabase:
     - Bloqueo de emails temporales/descartables y alias `+` + normalización de puntos en Gmail.
     - Huella de dispositivo + IP hasheadas con HMAC-SHA256.
     - Tope diario global atómico de **20 pruebas por día** (hora Argentina UTC-3).
   - Packs en ARS:
     - **Pack Prueba**: 10 fotos IA + Flyers ilimitados — `$2.900 ARS`
     - **Pack Emprendedor**: 30 fotos IA + Flyers ilimitados — `$6.900 ARS`
     - **Pack Comercio**: 80 fotos IA + Flyers ilimitados — `$14.900 ARS`
   - Webhook oficial de Mercado Pago (`/api/mercadopago/webhook`) con verificación `x-signature` e idempotencia total + verificación instantánea en `/pago/resultado`.

4. **PWA Instalable + Rendimiento Móvil**
   - `public/manifest.json`, íconos PWA (`192`, `512`, `maskable-512`, `apple-icon`), Service Worker (`public/sw.js`) con fallback offline y botón **«Instalar App en Celular / PC»**.
   - Sin `backdrop-blur` pesados en móvil para scroll fluido a 60fps.

---

## Instalación y puesta en marcha

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
Copiá `.env.example` a `.env.local` y cargá tus claves:
- `FAL_KEY` (https://fal.ai/dashboard/keys)
- `MERCADOPAGO_ACCESS_TOKEN` y `MERCADOPAGO_WEBHOOK_SECRET` (https://www.mercadopago.com.ar/developers)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

### 3. Crear las tablas en Supabase
Abrí **Supabase → SQL Editor** y ejecutá completo el archivo [`supabase/schema.sql`](./supabase/schema.sql).

> Las tablas usan prefijo exclusivo `fv_` (`fv_users`, `fv_payments`, `fv_generations`) y funciones `fv_*`, por lo que podés usarlas tanto en un proyecto nuevo de Supabase como en uno compartido sin mezclar datos con otras apps.

### 4. Comandos útiles
```bash
npm run dev      # Servidor local en http://localhost:3000
npm test         # Suite de tests unitarios (Vitest)
npm run build    # Build de producción (Next.js App Router)
```
