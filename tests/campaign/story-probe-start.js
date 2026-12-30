/* Classic watchdog: visible even if the SDK file fails to load or parse. */
(function(){setTimeout(function(){if(!window.BCStoryProbeStarted){var el=document.getElementById('status');if(el)el.textContent='Avvio non riuscito. Ricarica il collaudo oppure aprilo in Chrome.';}},16000);})();
