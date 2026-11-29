# Ingeniería Inversa · Bitly

> Análisis con Chrome DevTools sobre **Bitly** (`https://bitly.com`) como sitio de referencia para **Acortador de URL (CortoLink)**.

## 1. Hallazgos con DevTools (10 hallazgos)

### Estructura y Sistema de Diseño (Elements / Styles)
1. **Formulario principal sobre el pliegue:** Bitly prioriza la caja de acortamiento en el primer pantallazo para reducir fricción al usuario.
2. **Barra de navegación y jerarquía clara:** Separa productos, recursos y acciones principales en un encabezado fijo con botones de alto contraste.
3. **Sistema de diseño corporativo:** Utiliza azul marino oscuro, naranja intenso para botones primarios y tipografías web personalizadas.
4. **Componentes de tarjeta para métricas y enlaces:** Agrupa estadísticas y listas de URLs en contenedores con bordes suaves y etiquetas de estado.

![Elements y Styles en Bitly](capturas/01-bitly-elements.png)

### Red (Network)
5. **Alto volumen de peticiones:** Al recargar sin caché (`Ctrl + Shift + R`), Bitly dispara decenas de solicitudes entre bundles JS, fuentes, imágenes y analítica.
6. **Peso de carga elevado:** Los scripts de marketing, seguimiento y librerías frontend superan varios MB en la carga inicial.

![Pestaña Network en Bitly](capturas/02-bitly-network.png)

### Estado e Interacción (Application)
7. **Uso extensivo de Cookies y Local Storage:** Almacena preferencias de sesión, consentimiento y rastreadores de analítica en el navegador.
8. **Copiado rápido y actualización inmediata:** El flujo de creación y copia de enlaces cortos actualiza el DOM sin recargar la página completa.

![Pestaña Application en Bitly](capturas/03-bitly-application.png)

### Auditoría Lighthouse (Original)
9. **Rendimiento penalizado:** El JavaScript bloqueante y los scripts de terceros reducen el puntaje de Rendimiento en Lighthouse.
10. **Oportunidades de Prácticas recomendadas y Accesibilidad:** La carga de recursos de terceros y algunos contrastes generan advertencias en la auditoría automática.

![Lighthouse Bitly Original](capturas/04-lighthouse-original.png)

---

## 2. Tres problemas corregidos en `clon/` (CortoLink)

1. **Rendimiento sin scripts de terceros:** Se eliminaron trackers, fuentes externas y frameworks pesados usando HTML, CSS y JS puro con SVG en línea.
2. **Accesibilidad y semántica:** Etiquetas semánticas (`aside`, `nav`, `main`, `section`), atributos `aria-label` en formularios/botones y contraste superior a 4.5:1.
3. **Responsividad real a 375 px y 1280 px:** Menú lateral colapsable en móvil y tablas envueltas en `.table-wrap` para evitar desbordamientos horizontales.

![Vista móvil 375px de CortoLink](capturas/05-clon-movil.png)

---

## 3. Comparativa Lighthouse (Antes vs. Después)

| Métrica | Bitly (Antes) | CortoLink `clon/` (Después) | Mejora |
| --- | :---: | :---: | :---: |
| Rendimiento | `[26]` | `[100]` | `+[74]` |
| Accesibilidad | `[96]` | `[95]` | `-[1]` |
| Prácticas recomendadas | `[73]` | `[96]` | `+[23]` |
| SEO | `[92]` | `[100]` | `+[8]` |

![Lighthouse CortoLink Después](capturas/06-lighthouse-clon.png)