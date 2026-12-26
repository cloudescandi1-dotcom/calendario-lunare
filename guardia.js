// Se un altro sito mostra questa pagina dentro una cornice, al suo posto compare solo il collegamento al sito vero.
(function () {
  if (window.self === window.top) return;
  var h = document.documentElement;
  h.style.visibility = 'hidden';
  document.addEventListener('DOMContentLoaded', function () {
    var a = document.createElement('a');
    a.href = location.href.split(/[?#]/)[0]; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = 'Apri il Calendario lunare';
    document.body.replaceChildren(a);
    h.style.visibility = '';
  });
})();
