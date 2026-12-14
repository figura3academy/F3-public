# Figura 3 Academy · versión pública

Copia independiente y reducida del frontend de **Figura 3 Academy**. Conserva componentes del proyecto: tema claro/oscuro, estilos del portal, cálculo de racha y calculadora financiera web. La navegación de muestra usa material creado exclusivamente para este repositorio.

No incluye el catálogo de Figura 3: guías, banco de reactivos, exámenes, flashcards, videos, audio ni archivos de clase. Tampoco incluye usuarios, credenciales, código de pagos, rutas de administración, configuración productiva ni historial del repositorio privado. No inicia sesión ni llama a servicios externos.

Los archivos se distribuyen sin subcarpetas para que la copia sea fácil de inspeccionar.

## Ejecutar

Con Python 3:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abre [http://127.0.0.1:8000](http://127.0.0.1:8000). El tema y la configuración de la calculadora se guardan solo en el navegador. El avance de la muestra se reinicia al recargar.

## Pruebas

Con Node.js 20 o posterior, sin instalar paquetes:

```sh
npm test
```

Para mantener la versión pública separada, selecciona los cambios archivo por archivo. No hagas un fork, mirror ni merge del repositorio privado. Revisa que las nuevas vistas solo apunten a recursos locales y que los ejemplos sean inventados para la demo.
