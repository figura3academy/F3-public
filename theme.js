/* Figura 3 — control de tema (claro/oscuro) compartido.
   - Persiste en localStorage ('f3_theme')
   - Sincroniza entre la página, el shell del portal y sus iframes
   - Sincroniza entre pestañas */
(function () {
  var KEY = 'f3_theme';

  function current() {
    try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; }
    catch (e) { return 'light'; }
  }

  function apply(t) {
    var el = document.documentElement;
    if (t === 'dark') el.setAttribute('data-theme', 'dark');
    else el.removeAttribute('data-theme');
    forceRepaint();
  }

  // Algunos navegadores (Chrome) no recalculan los estilos de los descendientes
  // de un contenedor con backdrop-filter (la barra superior del landing) cuando
  // cambia un atributo del ancestro, así que al alternar el tema esa barra se
  // queda "a medias". Forzamos un re-cálculo sincrónico de esos contenedores
  // (display none -> previo dentro del mismo frame: sin parpadeo visible).
  function forceRepaint() {
    try {
      var nodes = document.querySelectorAll('.navbar, .sidebar');
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var prev = n.style.display;
        n.style.display = 'none';
        void n.offsetHeight;
        n.style.display = prev;
      }
    } catch (e) {}
  }

  function pushToFrames(t) {
    var frames = document.querySelectorAll('iframe');
    for (var i = 0; i < frames.length; i++) {
      try { frames[i].contentWindow.postMessage({ type: 'f3-theme', theme: t }, '*'); } catch (e) {}
    }
  }

  function set(t) {
    t = (t === 'dark') ? 'dark' : 'light';
    try { localStorage.setItem(KEY, t); } catch (e) {}
    apply(t);
    pushToFrames(t);
    // si estamos embebidos, avisar al contenedor
    if (window.parent !== window) {
      try { window.parent.postMessage({ type: 'f3-theme', theme: t }, '*'); } catch (e) {}
    }
  }

  function toggle() { set(current() === 'dark' ? 'light' : 'dark'); }

  window.F3Theme = { set: set, toggle: toggle, current: current };

  // Aplicar al cargar (respaldo del script inline del <head>)
  apply(current());

  // Mensajes entre marcos
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'f3-theme') {
      var t = (e.data.theme === 'dark') ? 'dark' : 'light';
      try { localStorage.setItem(KEY, t); } catch (_) {}
      apply(t);
      pushToFrames(t); // propagar hacia abajo
    }
  });

  // Sincronizar entre pestañas
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) apply(current());
  });

  // Cuando un iframe termina de cargar, enviarle el tema actual
  var frames = document.querySelectorAll('iframe');
  for (var i = 0; i < frames.length; i++) {
    (function (f) {
      f.addEventListener('load', function () {
        try { f.contentWindow.postMessage({ type: 'f3-theme', theme: current() }, '*'); } catch (e) {}
      });
    })(frames[i]);
  }

  // Reflejar el estado en cualquier checkbox de tema presente
  document.addEventListener('DOMContentLoaded', function () {
    var boxes = document.querySelectorAll('[data-f3-theme-checkbox]');
    for (var j = 0; j < boxes.length; j++) boxes[j].checked = (current() === 'dark');
  });
})();
