# ChanelRoyale
## Jugar
Abre el sitio servido por HTTP o HTTPS. En GitHub Pages, sube el contenido de esta carpeta a la raíz de la rama de publicación. El archivo index.html y las carpetas js, assets, vendor y css deben estar al mismo nivel. La página carga los módulos del juego y Three.js desde el mismo repositorio. Para probar en Windows con Python instalado, abre CMD en esa carpeta, ejecuta `py -m http.server 8000` y abre http://localhost:8000. Los participantes remotos abren el enlace HTTPS de Pages.

Selecciona personaje y habilidad secundaria. Practicar con bots inicia la misma secuencia que una sala privada. Comparte 12 segundos de calentamiento, aborda el avión y usa Espacio para saltar durante los 26 segundos del recorrido. WASD dirige la caída. Espacio abre el paracaídas y, cerca del suelo, se abre automáticamente. Todos aterrizan sin equipo. Entra en las casas y pulsa E junto al botín. En una sala privada el anfitrión comparte el código de seis caracteres y elige modo, mapa y relleno de CPU. La simulación vive en su navegador. Mantén esa pestaña en primer plano. El servicio público de señalización de PeerJS y la conectividad WebRTC intervienen en el juego por internet; para redes empresariales restrictivas puede hacer falta un servicio TURN propio. Al cerrar el anfitrión termina la sala.

## Controles de PC
Clic dentro del escenario para capturar el ratón. WASD para moverse, Shift para correr, Espacio para saltar, C/Ctrl para agacharse, botón izquierdo para disparar, derecho para acercar la cámara, R para recargar. Cambia entre las dos primarias y la pistola con 1/2/3 o rueda. E recoge el objeto más cercano. H mantenida usa un botiquín. G muestra la cobertura cristalina y clic la coloca. F mantenida reanima a un compañero a menos de 2,5 m. Al morir elige un superviviente con las flechas o la lista. Escape libera el ratón. Salir al vestíbulo permite empezar otra partida.

## Arte y código
Artemis, Apola, Polux y Castor utilizan Rogue, Mage, Barbarian y Knight de Kay Lousberg. Los cuatro GLB locales incluyen piel, huesos, materiales y clips. Se usan GLTFLoader, clonación de esqueletos y AnimationMixer para presentar y animar los mismos modelos durante el juego. Arte estilizado low-poly. KayKit Adventurers (CC0): https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0

Materiales y cielo CC0 de Poly Haven: https://polyhaven.com/a/grass_ground · https://polyhaven.com/a/concrete_floor_01 · https://polyhaven.com/a/wood_floor · https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky
Three.js r170 y PeerJS 1.5.5 usan la licencia MIT. La música no es necesaria para jugar; los efectos se sintetizan después del primer clic.

## Arquitectura
network.js gestiona la sala, equipos y canales; net-sync.js codifica controles y estados; maps.js define edificios y el índice espacial; simulation.js mantiene física, combate, tormenta, botín y supervivencia; gear.js crea equipo visual; art.js carga y anima personajes y agrupa el escenario por celdas; main.js conecta simulación, cámara, render y controles. La práctica funciona sin servicios externos después de servir estos archivos. Para recompilar tras editar las fuentes: npm ci y npm run build.

La capacidad configurada es de 50 participantes humanos y bots combinados. La tasa de cuadros y la cantidad sostenible de conexiones dependen del anfitrión, la GPU y la red. Los movimientos remotos se suavizan con interpolación; los actores se envían en instantáneas binarias completas y los cambios en coberturas y botín viajan por separado.
