/* Stub. The Square site's custom header code still loads
 *   https://openings.mikeandpattys.com/square-sections/header-bar.js
 * A redirect can't forward a script, so this loads the real one from its new
 * home. Repoint the Square tag at locations.mikeandpattys.com when convenient;
 * this stub then becomes unused. Source: mike-and-pattys/tools/openings-redirect/ */
(function () {
  var s = document.createElement('script');
  s.src = 'https://locations.mikeandpattys.com/square-sections/header-bar.js';
  s.defer = true;
  (document.head || document.documentElement).appendChild(s);
})();
