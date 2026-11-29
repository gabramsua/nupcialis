# Veta — El encargo, tal como llegó

Texto original de Gabriel (2026-11-29) y sus respuestas a las preguntas previas. Es
la fuente de la que salen `REQUISITOS.md` y el plan. **No se edita**: si algo cambia,
cambia en los requisitos y se anota en `PENDIENTES.md`.

---

## El encargo

Carmen tiene un estudio creativo que se encarga de hacer la papeleria de muchas bodas. Además de papelería le ofrece otros productos (acuarelas en vivo, etc). Ahora quiere ofrecerles la web con nuestra ayuda. Su idea es ELLA montarles el plan básico con sus acuarelas y papelería (los novios no tendrían acceso a ningún panel). Hemos llegado a un acuerdo económico y vamos a montarle una herramienta para gestionar con muchísima facilidad esas webs con sus imágenes y sus paletas de color etc.

No te lo he dicho pero vamos a seguir la estética de los paneles privados de nupcialis.

Los elementos del menú serán:

- Bodas: un panel para dar de alta bodas en un popup rellenando el mínimo de información necesaria(nombre novio, nombre novia, fecha boda, fecha de lanzamiento de la web, hacienda, iglesia, una flag para saber si tenemos toda la info completa para el lanzamiento (isInfoCompleta)). Habrá un listado con operaciones CRUD sobre cada boda. Obviamente podremos filtrar por todos los campos y agrupar por hacienda, iglesia, isInfoCompleta. Clickando en cada boda accederemos a una page detalle con toda la info y su galería de Acuarelas de cada boda. Aquí entrará en juego (copiamos toda la funcionalidad y la estética) el panel privado de las bodas de plan básico. Es decir: Datos de la Boda (no queremos "Cómo entran los invitados" ni "Acompañantes"), La Web, Diseño (aquí meteremos las plantillas y las paletas, pero luego hay un componente completo donde Carmen presentará sus propias paletas -cada boda puede tener su propia paleta de color-, (no queremos Foto de Portada, va en otro lugar ahora), Formulario de Confirmaciones, Cómo llegar, Regalos, Autobuses, Timeline, Preguntas Frecuentes).
- Avisos: saltará un badge en rojo si entramos en el tiempo antes de una boda para hacer las acuarelas y la web. Dicho umbral de tiempo será configurable en esa misma página de avisos.
- Paletas: Carmen ofrece una paleta de color específica para cada boda, Cada una tendrá su nombre y carmen las subirá en código hexadecimal. Esta page es necesario que sea extraordinariamente sencilla de trabajar con ella. Las podemos ordenar por tonalidades, así es más fácil y rápido para la usuaria.
- Fuentes: Tendremos unas fuentes precargadas, pero Carmen muchas veces utiliza las suyas para los proyectos de los novios. Le permitiremos subir las suyas mediante este componente. Es importante decirte que en todos sitios donde sea posible seleccionar una fuente, el select debe mostrar no sólo los nombres de las fuentes, sino cada una con su estilo visible para facilitar a la usuaria la gestión.
- Formulario de confirmación: Aquí gestionaremos unas preguntas precargadas para todas las bodas, para no tener que repetirlas en cada nueva boda. Luego, en cada boda por separado será posible editarlas o borrarlas, pero las precargamos antes porque son muy repetitivas.
- Preguntas Frecuentes: exactamente igual que el apartado anterior.
- Galería: Carmen podrá hacer CRUD de carpetas (estilo Google Drive). En ellas podrá subir imágenes que pueda reutilizar más adelante en otras bodas. Por ejemplo, las acuarelas de ciertas iglesias, haciendas... Cuando construya una boda le daremos la opción de cargar imágenes desde la galería. Es importante que sepas que estas imágenes son de muy alta calidad y pesan mucho.

Este es el panel de trabajo de Veta y de mí como superadmin. La idea es que manejen la información genérica de cada boda y, cuando creen una nueva de un nuevo cliente, sólo tienen que entrar en el detalle de esa boda para editar la información necesaria, subir las imágenes de las acuarelas que contrataron, y ordenar la web en función del gusto de los novios. Utilizar una plantilla y una paleta de color de manera muy intuitiva y fin. Hacerle la gestión lo más sencilla posible.

Contrataremos un dominio que está por decidir, y haremos exactamente igual que en nupcialis, esto es .dominio y el panel pues irá en dominio/webs. Ese dominio, aprovecharemos y lo engancharemos en el hosting de veta estudio creativo, que actualmente está en firebase.

Todas las bodas se iniciarán en estado BORRADOR y luego pasarán a PUBLICADA con su dominio correspondiente. Y un tiempo después de la boda (puede haber un aviso también para esto) las archivaremos sin borrar ninguna imagen, texto, ni datos.

En la parte pública de los novios, se verá muy parecido al plan básico actual de nupcialis. Esto es:

- Portada con foto/acuarela (la tiene que subir Veta), nombres y una cuenta atrás con la fecha. Puede ir seguida de un texto (fuente a elegir. Usar componente wysiwyg JODIT)
- Programa de la boda: Generalmente será una imagen (la tiene que subir Veta a cada boda), aunque podría ser el timeline del panel en algunos casos.
- Cómo llegar. Aquí hay dos opciones: A)una imagen en PNG que subirá Veta a cada boda. B) Cuatro posibles plantillas fijas donde Veta subirá las imágenes para cada boda. Plantilla 1: Dos fotografías en diagonal (esto es una en la esquina superior izquierda de su componente y la otra en la esquina inferior derecha del mismo). Plantilla 2: Igual que la plantilla 1 pero con otra imagen más ocupando TODO el fondo del componente. Plantilla 3: Tres fotografías en forma de V "uve". Plantilla 4: Igual que la plantilla 3 pero con otra imagen más ocupando TODO el fondo del componente. En la parte inferior de todo el componente de Cómo llegar estará la opción de poner un logo (de un autobús) con un pequeño Label explicativo. La información de los autobuses de la boda estará alojada en su propio componente.
- Autobuses: Utilizaremos el componente existente de nupcialis integramente.
- Confirmación: Utilizaremos el componente existente de nupcialis integramente.
- Preguntas Frecuentes: Utilizaremos el componente existente de nupcialis integramente.

Esta es toda la información por ahora, aunque iremos iterando sobre el producto. ¿alguna pregunta?

Quiero que me aconsejes si hacerla en un proyecto aparte o si es mejor hacerlo aquí dentro aunque despleguemos en un proyecto (seguramente VERCEL) completamente distinto al de nupcialis. Empieza dándome esta información y con todas las dudas que te puedan surgir, no quiero que empieces a trabajar en nada que no sea esto último por el momento.

---

## Respuestas a las preguntas (2026-11-29)

1. Veta es y será un cliente único.
2. Proyecto de Firebase nuevo, ya que es una app distinta. La información separada siempre que sea posible.
3. Su web actual enlaza al nuevo dominio. Por ejemplo, vetaec.com a su web y vetaec.com/webs a esta herramienta.
4. De momento marca blanca total, pero en standby o desconectado porque es posible que cambie.
5. Las mejoras de los componentes descritos llegan a Veta. Si se suman módulos nuevos, se añaden desconectados.
6. Solo el usuario de Carmen en Veta y Gabriel como superadmin. Si mañana alguien más necesita entrar, se le darán permisos.
7. Lo ideal, los dos (correo y contraseña, y Google), importando las credenciales de los usuarios de Veta para no darles contraseña nueva. Gabriel entrará con Google.
8. No hay listas de invitados por ninguna parte (más allá de las respuestas del formulario). No hay login en ningún momento para invitados ni novios. El formulario de confirmación es abierto; si el de Nupcialis no encaja, se modifica.
9. Las confirmaciones duplicadas o de broma no se evitan.
10. Un enlace privado de solo lectura y un botón de exportar a Excel. Ni Carmen ni Gabriel deben poder leer las respuestas de los invitados: token superlargo, regenerable y cifrado.
11. Todo (privacidad, responsable del tratamiento) a nombre de Veta.
12. Hacienda e iglesia: catálogo, pero también texto (Carmen lo pidió expresamente, con Jodit, fuentes, etc.).
13. El subdominio lo decide Veta al crear o editar la boda; lo habla antes con los novios.
14. La fecha de lanzamiento es solo una referencia para los avisos. La publicación es siempre manual.
15. «Info completa» es una casilla que marca Carmen. No impide publicar en ningún caso.
16. Archivada: «Esta boda ya se celebró». Botón de reactivar, aunque no se use nunca.
17. La foto de portada va donde se editan los detalles como la fecha de la cuenta atrás. Si Carmen la quiere en otro sitio, lo pedirá.
18. Las secciones se pueden ordenar y ocultar, igual que en Nupcialis.
19. Regalos se muestra si su visibilidad lo indica. Programa: o Carmen sube su imagen, o se muestra el timeline de la herramienta, elegido expresamente con un botón.
20. Tres umbrales de aviso (empezar acuarelas, tener la web lista, archivar después de la boda), contados desde la fecha de la boda.
21. Los avisos, de momento solo el badge.
22. Entre 3 y 6 colores por paleta. Pendiente de confirmar con Carmen.
23. Ordenar por tonalidad, según el color principal.
24. Cada boda guarda su copia de la paleta (y de las preguntas y FAQ precargadas).
25. Formatos de fuente: se aceptan todos y se convierte lo necesario.
26. Licencias de fuentes: Carmen lo asume al completo.
27. Tamaño de las imágenes: lo elegimos nosotros y Carmen las entrega así.
28. Galería: un solo nivel de carpetas.
29. Borrar una imagen usada: se avisa con los datos de las bodas (fecha, nombres…), distinguiendo archivadas y en uso, y se pregunta igualmente.
30. «Cómo llegar» con imagen sola: dos botones (ceremonia religiosa) o uno (civil).
31. Texto en «Cómo llegar», siempre debajo del banco de imágenes por si acaso. En móvil, la V se convierte en «>».
32. Autobús en «Cómo llegar»: casilla por boda, que se recuerda para las siguientes.
33. Interpolaciones de idioma desde el principio, aunque ahora solo castellano.
34. El dominio está por decidir (en conversaciones con Carmen).
35. Plazo: la herramienta funcionando para Navidad. La primera boda (abril) está vendida y Carmen quiere trabajar en ella el 1 de enero.

Sobre el despliegue: dos proyectos de Vercel sobre el mismo repositorio y la misma rama `main`, cada uno con su «Ignored Build Step»; nada de una rama larga para Veta.
