(function(){
  if (window.Chatlify) return;
  function createWidget(config){
    var root = document.createElement('div');
    root.id = 'chatlify-root';
    root.style.position = 'fixed';
    root.style.bottom = '20px';
    root.style.right = '20px';
    root.style.zIndex = '2147483647';
    var scriptEl = document.currentScript || document.querySelector('script[src*="widget.js"]');
    var base = scriptEl ? new URL(scriptEl.src).origin : location.origin;
    var originHost = location.host;
    var ts = Date.now();
    function mount(token){
      var src = (config && config.frameUrl) || (base+"/widget?projectId="+(config && config.projectId || 'demo')+"&origin="+encodeURIComponent(originHost)+"&ts="+ts+"&token="+encodeURIComponent(token||''));
      root.innerHTML = '<button id="chatlify-toggle" style="all:unset;background:#111;color:#fff;padding:12px 14px;border-radius:24px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.25)">Chat</button>'+
        '<iframe id="chatlify-frame" src="'+src+'" style="display:none;width:360px;height:520px;border:0;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.35);margin-top:8px;background:#fff"></iframe>';
      document.body.appendChild(root);
      var btn = document.getElementById('chatlify-toggle');
      var frame = document.getElementById('chatlify-frame');
      btn.addEventListener('click', function(){
        var open = frame.style.display !== 'none';
        frame.style.display = open ? 'none' : 'block';
        btn.textContent = open ? 'Chat' : 'Close';
      });
      window.addEventListener('message', function(e){
        if (!e || !e.data) return;
        if (e.data.type === 'chatlify:resize' && typeof e.data.height === 'number'){
          frame.style.height = e.data.height + 'px';
        }
      });
    }
    var provided = (config && config.token) || '';
    if (provided) {
      mount(provided);
    } else {
      fetch(base+"/api/widget/token?projectId="+(config && config.projectId || 'demo')+"&origin="+encodeURIComponent(originHost)+"&ts="+ts)
        .then(function(r){ return r.json(); })
        .then(function(j){ mount(j && j.token); })
        .catch(function(){ mount(''); });
    }
  }
  window.Chatlify = { init: createWidget };
})();


