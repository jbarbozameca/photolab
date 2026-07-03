# PhotoLab — Laboratorio interactivo de fotografía

Aplicación web educativa e interactiva para fotógrafos principiantes y avanzados.
HTML/CSS/JavaScript **vanilla** — sin frameworks, sin build, sin servidor. Funciona
abriendo `index.html` con doble clic y publicada en GitHub Pages.

**Autor:** Joshuan J. Barboza — Fotógrafo Leica · [ORCID](https://orcid.org/0000-0002-2896-1407)

## Qué incluye

- **Exposición interactiva**: sliders de apertura/obturación/ISO con las escalas fotográficas reales (paso completo y 1/3), motor de exposición físicamente correcto en espacio lineal (`E = (t/t0)·(N0²/N²)·(ISO/ISO0)`), clipping real, indicador EV, histograma RGB+luminancia en vivo, profundidad de campo, motion blur, ruido por ISO, balance de blancos en Kelvin (aproximación de Tanner Helland) y modo de **exposiciones equivalentes**.
- **Composición**: 22 reglas (tercios, áurea, líneas guía, Gestalt, momento decisivo…) con overlays SVG conmutables sobre imágenes de ejemplo.
- **Teoría del color**: círculo cromático interactivo (RGB/RYB), 6 armonías aplicadas a imagen, HSL, Kelvin y módulo Teal & Orange antes/después.
- **Simulador de cámaras**: controles esquemáticos *originales* inspirados en la ergonomía de Leica (Q3, protagonista), Sony, Canon y Nikon — sin logos ni menús propietarios — operando el mismo motor de imagen.
- **Extras**: focal y perspectiva, crop factor, calculadora DoF/hiperfocal con fórmulas reales, diagrama de luz, géneros y showcase de presets JB.
- **Retos gamificados** con evaluación explicada y quiz teórico.
- **Glosario** con búsqueda en vivo, **bilingüe ES/EN**, modo oscuro/claro, accesible y responsive.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub (p. ej. `photolab`).
2. Sube el **contenido** de esta carpeta a la rama `main` (arrastra los archivos en la web de GitHub o usa git).
3. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch** → rama `main`, carpeta `/ (root)` → **Save**.
4. En 1–2 minutos la app estará en `https://TU_USUARIO.github.io/photolab/`.

Notas:
- El archivo `.nojekyll` ya está incluido (evita el procesamiento Jekyll).
- Todas las rutas son relativas: la app funciona en cualquier subdirectorio.
- Alternativa: si prefieres servir desde `/docs`, mueve todo dentro de una carpeta `docs/` y selecciónala en Pages.

## Añadir tus propias fotos

1. Copia tus JPEG/WebP a `assets/img/samples/` con los nombres listados en `assets/data/samples.json` (p. ej. `tercios_01.jpg`, `momento_01.jpg`, `base_escena.jpg`).
2. Optimiza a ~1600 px de lado largo (calidad 80) para carga rápida.
3. Mientras una foto no exista, la app muestra automáticamente su placeholder SVG.
4. `base_escena.jpg` es especial: si existe, el motor de exposición la usa como fondo real de la escena.
5. Si añades entradas nuevas a `samples.json`, ejecuta también el paso "Espejos de datos" de abajo.

## Espejos de datos (`assets/data/*.js`)

Los datos canónicos viven en los `.json`. Para que la app funcione también con
doble clic (`file://`, donde los navegadores bloquean `fetch`), cada JSON tiene un
espejo `.js` que define una variable global. **Si editas un JSON**, regenera su espejo:

```bash
cd assets/data
for f in samples composition cameras glossary; do
  printf 'window.DATA_%s = ' "$(echo $f | tr a-z A-Z)" > $f.js && cat $f.json >> $f.js && printf ';\n' >> $f.js
done
printf 'window.I18N_ES = ' > i18n.es.js && cat i18n.es.json >> i18n.es.js && printf ';\n' >> i18n.es.js
printf 'window.I18N_EN = ' > i18n.en.js && cat i18n.en.json >> i18n.en.js && printf ';\n' >> i18n.en.js
```

(En GitHub Pages la app lee los `.json` directamente vía `fetch`; los espejos solo
actúan como respaldo offline.)

## Estructura

```
photolab/
├── index.html            SPA con navegación por pestañas y hash routing
├── .nojekyll             desactiva Jekyll en Pages
├── favicon.svg           icono original (diafragma teal-orange)
├── LICENSE               copyright
└── assets/
    ├── css/              themes.css (variables/paleta) + styles.css
    ├── js/               engine.js (motor compartido), histogram.js, i18n.js,
    │                     exposure.js, composition.js, color.js, cameras.js,
    │                     extras.js, quiz.js, main.js
    ├── data/             *.json (canónicos) + *.js (espejos file://)
    └── img/
        ├── samples/      tus fotos + placeholders SVG
        ├── icons/        iconografía vectorial original
        └── textures/     grano SVG (feTurbulence) para referencia
```

## Créditos y licencias de terceros

- **Google Fonts** vía CDN: [Playfair Display](https://fonts.google.com/specimen/Playfair+Display) y [Inter](https://fonts.google.com/specimen/Inter), ambas bajo licencia [SIL Open Font License 1.1](https://scripts.sil.org/OFL). Único recurso externo; el resto es 100 % local y sin dependencias.
- Conversión temperatura de color→RGB: aproximación publicada por **Tanner Helland** (algoritmo público ampliamente reimplementado), reescrita para este proyecto.
- Todo el código, textos, diseño, ilustraciones SVG y presets: © 2026 Joshuan J. Barboza (ver `LICENSE`).
