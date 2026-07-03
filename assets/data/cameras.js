window.DATA_CAMERAS = {
  "brands": [
    {
      "id": "leica",
      "label": "Leica (Q3)",
      "accent": "#c0392b",
      "topDialLabel": "T",
      "secondDialLabel": "EV",
      "hasApertureRing": true,
      "modes": ["P", "A", "S", "M"],
      "note": {
        "es": "Perfil inspirado en la ergonomía Leica estilo Q3: anillo de apertura en el objetivo con posición A, dial de obturación con posición A, botón/dial ISO, rueda de pulgar y enfoque manual con escala de distancia. Con el anillo y el dial en A, la cámara trabaja en automático; girando uno u otro pasas a A (prioridad apertura), S (prioridad obturación) o M. El crop digital 28/35/50/75/90 mm recorta el sensor de 60 MP manteniendo el punto de vista.",
        "en": "Profile inspired by Leica Q3-style ergonomics: aperture ring on the lens with an A position, shutter dial with an A position, ISO button/dial, thumb wheel and manual focus with a distance scale. With both ring and dial on A, the camera runs fully automatic; turning either gives you A (aperture priority), S (shutter priority) or M. The 28/35/50/75/90 mm digital crop trims the 60 MP sensor while keeping the viewpoint."
      },
      "tooltips": {
        "mode": { "es": "En este diseño no hay dial PASM: el modo surge de las posiciones A del anillo de apertura y del dial de obturación. Ambos en A = P; solo apertura manual = A; solo obturación manual = S; ambos manuales = M.", "en": "There is no PASM dial in this design: the mode emerges from the A positions of the aperture ring and shutter dial. Both on A = P; only aperture manual = A; only shutter manual = S; both manual = M." },
        "aperture": { "es": "Anillo de apertura físico en el objetivo (f/1.7–f/16 en la Q3 real). Girarlo hacia números bajos abre el diafragma: más luz y menos profundidad de campo. Consejo: f/8 y esperar el momento.", "en": "Physical aperture ring on the lens (f/1.7–f/16 on the real Q3). Turning toward low numbers opens the diaphragm: more light, less depth of field. Tip: f/8 and wait for the moment." },
        "shutter": { "es": "Dial superior de obturación con velocidades grabadas y posición A. Velocidades largas revelan movimiento; cortas lo congelan. La ventaja del dial físico: ves el ajuste sin encender la cámara.", "en": "Top shutter dial with engraved speeds and an A position. Long speeds reveal motion; short ones freeze it. The physical dial's advantage: you see the setting with the camera off." },
        "iso": { "es": "En diseños tipo Q3 el ISO se ajusta con un botón + rueda. Duplicar ISO = +1 EV de brillo pero más ruido. Mantén ISO base (100) siempre que puedas.", "en": "On Q3-style designs ISO is set with a button + wheel. Doubling ISO = +1 EV brighter but noisier. Stay at base ISO (100) whenever possible." },
        "evcomp": { "es": "Rueda de pulgar: en A/S/P compensa la exposición medida (±3 EV). Útil para siluetas (−1 EV) o neblina clara (+0.7 EV).", "en": "Thumb wheel: in A/S/P it compensates the metered exposure (±3 EV). Useful for silhouettes (−1 EV) or bright mist (+0.7 EV)." },
        "wb": { "es": "Balance de blancos: presets por tipo de luz o AWB. En RAW (DNG) el WB es reversible; en JPEG queda 'horneado'.", "en": "White balance: presets per light type or AWB. In RAW (DNG) WB is reversible; in JPEG it is baked in." },
        "focus": { "es": "AF-S para sujetos quietos, AF-C para seguimiento, MF con anillo y escala de distancia grabada: la base del enfoque zonal de calle.", "en": "AF-S for still subjects, AF-C for tracking, MF with a ring and engraved distance scale: the basis of street zone focusing." },
        "area": { "es": "Punto: precisión máxima. Zona: sujetos en movimiento moderado. Amplio: la cámara decide (útil en momentos imprevisibles).", "en": "Point: maximum precision. Zone: moderately moving subjects. Wide: the camera decides (useful for unpredictable moments)." },
        "drive": { "es": "Único: un disparo por pulsación, disciplina de visor. Continuo: ráfaga para el gesto exacto. Temporizador: autorretratos y trípode.", "en": "Single: one shot per press, viewfinder discipline. Continuous: burst for the exact gesture. Timer: self-portraits and tripod." },
        "meter": { "es": "Matricial: media inteligente de toda la escena. Central: prioriza el centro. Puntual: mide solo ~3 % (clave para siluetas y contraluces).", "en": "Matrix: intelligent average of the whole scene. Center-weighted: favors the center. Spot: meters only ~3 % (key for silhouettes and backlight)." }
      },
      "extras": [
        {
          "type": "crop",
          "name": { "es": "Crop digital", "en": "Digital crop" },
          "values": [28, 35, 50, 75, 90],
          "tooltip": { "es": "Recorte digital 28/35/50/75/90 mm: encuadra como focales clásicas usando el centro del sensor de 60 MP. No cambia la perspectiva (no te mueves), solo el ángulo de visión. A 90 mm quedan ~7 MP: suficiente para web.", "en": "28/35/50/75/90 mm digital crop: frames like classic focal lengths using the center of the 60 MP sensor. Perspective doesn't change (you don't move), only the angle of view. At 90 mm ~7 MP remain: fine for web." }
        }
      ]
    },
    {
      "id": "sony",
      "label": "Sony (a6700 / FX3)",
      "accent": "#e8853c",
      "topDialLabel": "PASM",
      "secondDialLabel": "EV",
      "hasApertureRing": false,
      "modes": ["P", "A", "S", "M"],
      "note": {
        "es": "Perfil inspirado en la ergonomía Sony: dial de modos PASM, dial dedicado de compensación de exposición (a6700), botones personalizables C1–C4 y AF en tiempo real con detección de sujeto. En la FX3 (vídeo) destacan los picture profiles y S-Log3.",
        "en": "Profile inspired by Sony ergonomics: PASM mode dial, dedicated exposure-compensation dial (a6700), customizable C1–C4 buttons and real-time AF with subject detection. On the FX3 (video), picture profiles and S-Log3 stand out."
      },
      "tooltips": {
        "mode": { "es": "Dial de modos: P (programa), A (prioridad de apertura), S (prioridad de obturación), M (manual). En A tú fijas f/N y la cámara calcula t; en S al revés.", "en": "Mode dial: P (program), A (aperture priority), S (shutter priority), M (manual). In A you set f/N and the camera computes t; in S the reverse." },
        "aperture": { "es": "La apertura se controla con la rueda delantera/trasera según el modo. Mismo efecto físico que cualquier anillo: N bajo = más luz y menos DoF.", "en": "Aperture is set with the front/rear wheel depending on mode. Same physical effect as any ring: low N = more light, less DoF." },
        "shutter": { "es": "Rueda de obturación electrónica: hasta 1/8000 mecánico típico. Para vídeo, regla del ángulo de obturación: t ≈ 1/(2×fps).", "en": "Electronic shutter wheel: typically up to 1/8000 mechanical. For video, shutter-angle rule: t ≈ 1/(2×fps)." },
        "iso": { "es": "ISO en la rueda trasera o botón dedicado. Los sensores modernos son 'ISO invariantes' en gran medida: subexponer y levantar en RAW rinde parecido a subir ISO.", "en": "ISO on the rear wheel or a dedicated button. Modern sensors are largely 'ISO invariant': underexposing and lifting in RAW performs similarly to raising ISO." },
        "evcomp": { "es": "La a6700 dedica un dial físico a la compensación (±3 EV o más): el control más usado en prioridad de apertura.", "en": "The a6700 dedicates a physical dial to compensation (±3 EV or more): the most-used control in aperture priority." },
        "wb": { "es": "WB con presets o Kelvin directo. En S-Log3 se recomienda fijar WB (no AWB) para gradación consistente.", "en": "WB via presets or direct Kelvin. In S-Log3, fixed WB (not AWB) is recommended for consistent grading." },
        "focus": { "es": "Concepto de AF en tiempo real: detección y seguimiento de ojos/sujetos que 'se pega' al objetivo. AF-C + área amplia es la receta de acción.", "en": "Real-time AF concept: eye/subject detection and tracking that 'sticks' to the target. AF-C + wide area is the action recipe." },
        "area": { "es": "Punto ampliable, zona o amplio. Los botones C1–C4 permiten cambiar de área con el pulgar sin mirar el menú.", "en": "Expandable point, zone or wide. C1–C4 buttons let you switch areas with your thumb without menus." },
        "drive": { "es": "Único / continuo (hasta 11 fps en la a6700) / temporizador. En ráfaga, el buffer manda: dispara en ráfagas cortas.", "en": "Single / continuous (up to 11 fps on the a6700) / timer. In burst, the buffer rules: shoot short bursts." },
        "meter": { "es": "Medición multisegmento, ponderada al centro o puntual, igual que el estándar de la industria.", "en": "Multi-segment, center-weighted or spot metering, per industry standard." }
      },
      "extras": [
        {
          "type": "info",
          "name": { "es": "Picture Profile / S-Log3 (FX3)", "en": "Picture Profile / S-Log3 (FX3)" },
          "tooltip": { "es": "S-Log3 es una curva logarítmica que comprime ~14+ stops de rango dinámico en el archivo de vídeo: la imagen sale 'lavada' a propósito para conservar luces y sombras, y se gradúa en post (corrección + look). Úsalo cuando vayas a etalonar; evítalo si necesitas entregar directo de cámara. Expón +1.7 EV aprox. sobre la medición para limpiar las sombras.", "en": "S-Log3 is a logarithmic curve compressing ~14+ stops of dynamic range into the video file: footage looks 'washed out' on purpose to preserve highlights and shadows, then gets graded in post (correction + look). Use it when you'll color grade; avoid it for straight-out-of-camera delivery. Expose about +1.7 EV over the meter to clean up shadows." }
        },
        {
          "type": "info",
          "name": { "es": "Botones C1–C4", "en": "C1–C4 buttons" },
          "tooltip": { "es": "Botones personalizables: asigna ISO, área AF, detección de sujeto o zebra. La filosofía Sony: configura una vez, no vuelvas al menú.", "en": "Customizable buttons: assign ISO, AF area, subject detection or zebra. The Sony philosophy: configure once, never revisit the menu." }
        }
      ]
    },
    {
      "id": "canon",
      "label": "Canon",
      "accent": "#b03030",
      "topDialLabel": "Av/Tv",
      "secondDialLabel": "◎",
      "hasApertureRing": false,
      "modes": ["P", "Av", "Tv", "M", "B"],
      "note": {
        "es": "Perfil inspirado en la ergonomía Canon: dial P/Av/Tv/M/B (Av = prioridad de apertura, Tv = prioridad de tiempo, B = bulb), rueda principal junto al disparador, rueda de control trasera y menú rápido 'Q' para ajustes en pantalla. El AF de tipo Dual Pixel usa cada fotodiodo doble del sensor para enfocar por detección de fase en todo el encuadre.",
        "en": "Profile inspired by Canon ergonomics: P/Av/Tv/M/B dial (Av = aperture priority, Tv = time priority, B = bulb), main wheel by the shutter button, rear control wheel and 'Q' quick menu for on-screen settings. Dual Pixel-type AF uses each dual photodiode on the sensor for phase-detect focusing across the frame."
      },
      "tooltips": {
        "mode": { "es": "Nomenclatura Canon: Av (Aperture value) = prioridad de apertura; Tv (Time value) = prioridad de obturación; B (Bulb) mantiene el obturador abierto mientras pulsas: larga exposición y astro.", "en": "Canon naming: Av (Aperture value) = aperture priority; Tv (Time value) = shutter priority; B (Bulb) keeps the shutter open while pressed: long exposure and astro." },
        "aperture": { "es": "En Av, la rueda principal cambia la apertura. Recuerda: número f = focal/diámetro de pupila; f/2 en un 50 mm es una pupila de 25 mm.", "en": "In Av, the main wheel changes aperture. Remember: f-number = focal length/pupil diameter; f/2 on a 50 mm is a 25 mm pupil." },
        "shutter": { "es": "En Tv, la rueda principal cambia el tiempo. En M usas rueda principal (t) y trasera (N) a la vez.", "en": "In Tv, the main wheel changes time. In M you use the main wheel (t) and the rear wheel (N) simultaneously." },
        "iso": { "es": "Botón ISO + rueda. El concepto 'Auto ISO con límite' es clave: fija t y N creativos y deja que el ISO absorba la variación de luz.", "en": "ISO button + wheel. 'Auto ISO with a cap' is key: set creative t and N and let ISO absorb light changes." },
        "evcomp": { "es": "Compensación con la rueda trasera (en Av/Tv/P). El exposímetro de la pantalla muestra la desviación en EV.", "en": "Compensation via the rear wheel (in Av/Tv/P). The on-screen meter shows the deviation in EV." },
        "wb": { "es": "Presets estándar + Kelvin. El menú rápido 'Q' da acceso táctil directo a WB, AF y medición sin bucear en menús.", "en": "Standard presets + Kelvin. The 'Q' quick menu gives direct touch access to WB, AF and metering without menu diving." },
        "focus": { "es": "Enfoque tipo Dual Pixel (explicado genéricamente): cada píxel se divide en dos fotodiodos que comparan fase, logrando AF rápido y suave también en vídeo.", "en": "Dual Pixel-type focusing (generic explanation): each pixel splits into two photodiodes comparing phase, giving fast, smooth AF in video too." },
        "area": { "es": "Punto único, zona o seguimiento en todo el área con detección de personas/animales/vehículos.", "en": "Single point, zone, or whole-area tracking with people/animal/vehicle detection." },
        "drive": { "es": "Único / continuo / temporizador (2 s y 10 s). El de 2 s evita trepidación en trípode sin disparador remoto.", "en": "Single / continuous / timer (2 s and 10 s). The 2 s timer avoids shake on a tripod without a remote." },
        "meter": { "es": "Evaluativa (matricial), ponderada al centro, parcial (~6 %) y puntual (~3 %).", "en": "Evaluative (matrix), center-weighted, partial (~6 %) and spot (~3 %)." }
      },
      "extras": [
        {
          "type": "info",
          "name": { "es": "Menú rápido 'Q'", "en": "'Q' quick menu" },
          "tooltip": { "es": "Concepto de panel rápido: un botón abre una cuadrícula táctil con los 10 ajustes esenciales. Filosofía: los ojos en la escena, no en el menú.", "en": "Quick panel concept: one button opens a touch grid with the 10 essential settings. Philosophy: eyes on the scene, not the menu." }
        }
      ]
    },
    {
      "id": "nikon",
      "label": "Nikon",
      "accent": "#d4af37",
      "topDialLabel": "PASM",
      "secondDialLabel": "◎",
      "hasApertureRing": false,
      "modes": ["P", "A", "S", "M"],
      "note": {
        "es": "Perfil inspirado en la ergonomía Nikon: dial PASM, diales de comando frontal (apertura) y trasero (obturación), menú 'i' de acceso rápido personalizable y modos de área AF que van del punto preciso al seguimiento 3D.",
        "en": "Profile inspired by Nikon ergonomics: PASM dial, front (aperture) and rear (shutter) command dials, customizable 'i' quick menu and AF-area modes ranging from pinpoint to 3D tracking."
      },
      "tooltips": {
        "mode": { "es": "Dial PASM clásico. La correspondencia con Canon: A = Av, S = Tv. Mismos conceptos, distinta etiqueta.", "en": "Classic PASM dial. Canon correspondence: A = Av, S = Tv. Same concepts, different labels." },
        "aperture": { "es": "Dial de comando frontal (bajo el dedo medio): apertura en modos A y M. La separación frontal/trasero permite operar M sin soltar el agarre.", "en": "Front command dial (under the middle finger): aperture in A and M modes. The front/rear split lets you run M without shifting grip." },
        "shutter": { "es": "Dial de comando trasero (pulgar): obturación en S y M. Girar hacia la derecha acelera el tiempo en la configuración por defecto.", "en": "Rear command dial (thumb): shutter in S and M. Rolling right speeds up time in the default configuration." },
        "iso": { "es": "Botón ISO + dial trasero. Concepto útil de Nikon: 'Auto ISO con velocidad mínima' ligada a la focal.", "en": "ISO button + rear dial. A useful Nikon concept: 'Auto ISO with minimum shutter speed' tied to focal length." },
        "evcomp": { "es": "Botón +/- junto al disparador + dial trasero: compensación rápida sin apartar el ojo del visor.", "en": "+/- button by the shutter release + rear dial: quick compensation without leaving the viewfinder." },
        "wb": { "es": "Presets + Kelvin + WB personalizado midiendo una carta gris. El menú 'i' lo pone a dos toques.", "en": "Presets + Kelvin + custom WB metered from a gray card. The 'i' menu puts it two taps away." },
        "focus": { "es": "AF-S (single) / AF-C (continuo) / MF. En AF-C, el modo de área decide cuánta 'libertad' tiene el sistema para seguir al sujeto.", "en": "AF-S (single) / AF-C (continuous) / MF. In AF-C, the area mode decides how much 'freedom' the system has to track the subject." },
        "area": { "es": "Modos de área AF: punto preciso, punto único, área dinámica, zona amplia (S/L) y seguimiento 3D que persigue al sujeto por todo el encuadre.", "en": "AF-area modes: pinpoint, single point, dynamic area, wide area (S/L) and 3D tracking that chases the subject across the frame." },
        "drive": { "es": "Único / continuo L y H / temporizador. En continuo L (~3–5 fps) mantienes control; en H priorizas la ráfaga.", "en": "Single / continuous L and H / timer. Continuous L (~3–5 fps) keeps control; H prioritizes the burst." },
        "meter": { "es": "Matricial (el término lo popularizó Nikon), ponderada al centro y puntual ligada al punto AF activo: rasgo clásico de la marca.", "en": "Matrix (a term Nikon popularized), center-weighted and spot linked to the active AF point: a classic brand trait." }
      },
      "extras": [
        {
          "type": "info",
          "name": { "es": "Menú 'i'", "en": "'i' menu" },
          "tooltip": { "es": "Panel rápido personalizable de 12 casillas: el equivalente Nikon al 'Q' de Canon o al Fn de Sony. Configúralo con tus 12 ajustes reales.", "en": "Customizable 12-slot quick panel: Nikon's equivalent to Canon's 'Q' or Sony's Fn. Set it up with your 12 real-world settings." }
        }
      ]
    }
  ]
}
;
