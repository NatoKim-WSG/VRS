// lookup.js — HTTPS-safe, prefers same-origin when page is HTTPS

(function () {
  'use strict';

  var FACE_THRESHOLD = 15.0;

  // DOM
  var q = function (s) { return document.querySelector(s); };
  var form       = q('#form');
  var lastName   = q('#lastName');
  var firstName  = q('#firstName');
  var video      = q('#video');
  var canvas     = q('#canvas');
  var preview    = q('#preview');
  var img        = q('#img');
  var btnOpen    = q('#btnOpen');
  var btnShot    = q('#btnShot');
  var btnRetake  = q('#btnRetake');
  var btnVerify  = q('#btnVerify');
  var overlay    = q('#overlay');
  var statusBox  = q('#status');
  var resultBox  = q('#result');
  var scoreEl    = q('#score');
  var ids        = q('#ids');
  var rec        = q('#rec');

  // Build API URLs
  function apiUrl(path) {
    if (window.location.protocol === 'https:') {
      // Same-origin paths through the reverse proxy
      return path;
    }
    // HTTP page: call PHP built-in server on :9001
    return window.location.protocol + '//' + window.location.hostname + ':9001' + path;
  }

  // Helpers
  function esc(s) {
    var d = document.createElement('div');
    d.textContent = (s == null ? '' : String(s));
    return d.innerHTML;
  }
  function row(label, value) {
    return '<div class="row"><div><strong>' + esc(label) + '</strong></div><div>' + esc(String(value)) + '</div></div>';
  }

  var stream = null, faceB64 = null, camReady = false;
  function setVerifyEnabled() { btnVerify.disabled = !(lastName.value.trim() && firstName.value.trim() && faceB64); }
  function stopCam(){ if(stream){ try{ stream.getTracks().forEach(function(t){t.stop();}); }catch(_){} stream=null; } }
  window.addEventListener('beforeunload', stopCam);

  function humanCameraErr(err){
    var m = String((err && err.message) || err || 'Unknown error');
    if (m.indexOf('NotAllowedError') >= 0) return 'Camera permission was denied. Please allow camera access.';
    if (m.indexOf('NotFoundError') >= 0) return 'No camera device found. Connect a camera or enable it.';
    if (m.indexOf('NotReadableError') >= 0) return 'Camera is in use by another application or tab.';
    if (m.indexOf('OverconstrainedError') >= 0) return 'Requested resolution not supported. Retrying with defaults may help.';
    if (m.indexOf('SecurityError') >= 0) return 'Camera blocked by browser policy. Check site permissions.';
    return m;
  }

  // Events
  lastName.addEventListener('input', setVerifyEnabled);
  firstName.addEventListener('input', setVerifyEnabled);
  btnOpen.addEventListener('click', handleOpenClick, { passive: true });
  btnShot.addEventListener('click', handleShotClick);
  btnRetake.addEventListener('click', handleRetakeClick);
  form.addEventListener('submit', handleSubmit);
  btnOpen.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); btnOpen.click(); } });

  // Camera
  async function handleOpenClick(){
    try{
      btnOpen.disabled = true;
      btnOpen.textContent = 'Starting camera...';
      var constraints = { video:{ width:{ideal:1280}, height:{ideal:720}, facingMode:'user' }, audio:false };
      try{ stream = await navigator.mediaDevices.getUserMedia(constraints); }
      catch(_){ stream = await navigator.mediaDevices.getUserMedia({ video:true, audio:false }); }
      video.srcObject = stream; video.muted = true; video.playsInline = true;
      try{ await video.play(); }catch(_){}
      await new Promise(function(res){ if(video.readyState>=1) return res(); video.onloadedmetadata=function(){res();}; });
      camReady = true;
      video.classList.remove('hide'); btnShot.classList.remove('hide'); btnOpen.classList.add('hide');
      statusBox.textContent = 'Camera ready. Align face and click Capture.';
    }catch(err){
      statusBox.textContent = humanCameraErr(err);
      btnOpen.disabled=false; btnOpen.textContent='Start camera';
    }
  }

  function handleShotClick(){
    if(!camReady){ alert('Camera not ready yet. Try again.'); return; }
    var w = video.videoWidth || 640, h = video.videoHeight || 480;
    canvas.width=w; canvas.height=h;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, w, h);
    faceB64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
    img.src = 'data:image/jpeg;base64,' + faceB64;
    preview.classList.remove('hide'); video.classList.add('hide'); btnShot.classList.add('hide'); btnRetake.classList.remove('hide');
    stopCam(); setVerifyEnabled();
  }

  function handleRetakeClick(){
    faceB64=null; setVerifyEnabled(); preview.classList.add('hide'); btnRetake.classList.add('hide'); btnOpen.classList.remove('hide');
    statusBox.textContent='Retake when ready.';
  }

  // Health check
  async function pingHealth(){
    try{
      var r = await fetch(apiUrl('/verify_face.php?health=1'), { method:'GET', cache:'no-store' });
      return r.ok;
    }catch(_){ return false; }
  }

  // Submit
  async function handleSubmit(ev){
    ev.preventDefault();
    if (btnVerify.disabled) return;

    overlay.classList.remove('hide'); resultBox.classList.add('hide');
    statusBox.textContent = 'Checking API reachability...';

    var ok = await pingHealth();
    if(!ok){
      overlay.classList.add('hide');
      statusBox.textContent =
        'Error: Failed to reach verify_face.php at ' + apiUrl('/verify_face.php') + '\n' +
        'If this page is HTTPS, ensure /verify_face.php is proxied on the same HTTPS origin.';
      return;
    }

    statusBox.textContent = 'Running face identification...';

    try{
      // Identify
      var idRes = await fetch(apiUrl('/verify_face.php'), {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ faceImage: faceB64, threshold: FACE_THRESHOLD })
      });

      if (!idRes.ok) {
        var diagTxt = await idRes.text().catch(function(){ return ''; });
        var msg = 'Face verification API error ' + idRes.status;
        try {
          var d = JSON.parse(diagTxt);
          if (d && d.message) msg = d.message + ' (HTTP ' + (d.http || idRes.status) + ')';
          if (d && d.abis_url) msg += '\nABIS URL: ' + d.abis_url;
          if (d && d.body) msg += '\nBody: ' + String(d.body).slice(0,300);
        } catch(_) {
          if (diagTxt) msg += '\n' + diagTxt.slice(0,300);
        }
        throw new Error(msg);
      }

      var idJson = await idRes.json();
      if (!idJson.success) {
        statusBox.textContent = idJson.message || 'No match or score above threshold.';
        overlay.classList.add('hide');
        return;
      }

      // Duplicate-style message
      statusBox.textContent =
        'Registration Failed\n' +
        'Registration failed: A person with matching biometrics is already registered. ' +
        'Matching Record: ' + idJson.encounterId + ' ' +
        'Similarity Score: ' + idJson.score;

      scoreEl.textContent = idJson.score;
      ids.innerHTML =
        '<span class="pill">Encounter ID: <strong>' + esc(idJson.encounterId) + '</strong></span>' +
        '<span class="pill">Person ID: <strong>' + esc(idJson.personId || '—') + '</strong></span>';

      // Fetch record
      var recRes = await fetch(apiUrl('/fetch_voter.php?encounter_id=') + encodeURIComponent(idJson.encounterId));
      if(!recRes.ok) throw new Error('Record fetch error ' + recRes.status);
      var recJson = await recRes.json();

      var r = (recJson && recJson.success === true && recJson.record && typeof recJson.record === 'object' && !Array.isArray(recJson.record))
        ? recJson.record : null;

      if(!r){
        rec.innerHTML = '<em>No voter record found for this encounter.</em>';
      } else {
        var fullName = ((r.last_name||'') + ', ' + (r.first_name||'') + ' ' + (r.middle_name||'') + ' ' + (r.suffix||''))
          .replace(/\s+/g,' ').replace(/,\s*$/,'').trim();
        var address = ((r.house_street||'') + ', ' + (r.barangay||'') + ', ' + (r.city_municipality||'') + ', ' + (r.province||''))
          .replace(/^,\s*/,'').replace(/,\s*$/,'').trim();
        var birthPlace = ((r.birth_city_municipality||'') + ', ' + (r.birth_province||''))
          .replace(/^,\s*/,'').replace(/,\s*$/,'').trim();
        var contact = ((r.contact_number||'') + ' ' + (r.email||'')).trim() || '—';
        var special = [
          (r.indigenous_people===true || r.indigenous_people==='t') ? 'Indigenous People' : null,
          (r.illiterate===true || r.illiterate==='t') ? 'Illiterate' : null,
          (r.senior_citizen===true || r.senior_citizen==='t') ? 'Senior Citizen' : null,
          (r.pwd===true || r.pwd==='t') ? 'PWD' : null
        ].filter(Boolean).join(', ') || '—';

        rec.innerHTML =
          row('Full name', fullName) +
          row('Address', address) +
          row('Birth date', r.birth_date || '—') +
          row('Birth place', birthPlace) +
          row('Citizenship', r.citizenship || '—') +
          row('Sex', r.sex || '—') +
          row('Civil status', r.civil_status || '—') +
          row('Father', r.father_name || '—') +
          row("Mother's maiden", r.mother_maiden_name || '—') +
          row('Contact', contact) +
          row('Special', special);
      }

      resultBox.classList.remove('hide');
    }catch(err){
      statusBox.textContent = 'Error: ' + String((err && err.message) || err);
    }finally{
      overlay.classList.add('hide');
    }
  }

})();
