/* Shared Value copy control. Uses the browser clipboard only. */
(function () {
  function flash(button, message) {
    var original = button.getAttribute('data-label') || button.textContent;
    button.setAttribute('data-label', original);
    button.textContent = message;
    window.setTimeout(function () {
      button.textContent = original;
    }, 1600);
  }

  function bind(button) {
    button.addEventListener('click', function () {
      var address = button.getAttribute('data-address') || '';
      if (!address || !navigator.clipboard || !navigator.clipboard.writeText) {
        flash(button, 'Copy unavailable');
        return;
      }
      navigator.clipboard.writeText(address).then(function () {
        flash(button, 'Copied');
      }).catch(function () {
        flash(button, 'Copy unavailable');
      });
    });
  }

  function mount() {
    var buttons = document.querySelectorAll('.copy-address');
    for (var i = 0; i < buttons.length; i++) bind(buttons[i]);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
