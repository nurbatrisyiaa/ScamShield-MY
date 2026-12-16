'use strict';
// Local image and live camera decoding; never navigate, execute or submit the decoded payload.
(() => {
  const input=$('qr-file'), preview=$('qr-preview'), image=$('qr-image'), filename=$('qr-filename');
  const decode=$('decode-qr'), clear=$('clear-qr'), status=$('qr-status'), content=$('qr-content'), value=$('qr-value'), result=$('qr-result');
  const startCamera=$('start-camera'), stopButton=$('stop-camera'), cameraView=$('camera-view'), video=$('qr-video');
  let cameraActive=false,cameraToken=0,stream=null,scanTimer=null;
  let statusMode='image';
  let objectURL=null, ready=false, selection=0, busy=false, payload=null, statusKey='', statusError=false, libraryPromise=null;
  function setStatus(key='',error=false){statusKey=key;statusError=error;const target=statusMode==='camera'?$('camera-status'):status;const other=statusMode==='camera'?status:$('camera-status');other.textContent='';target.textContent=key?t(key):'';target.dataset.error=String(error);}
  function setBusy(flag){busy=flag;input.disabled=flag;clear.disabled=flag;decode.disabled=flag||!ready;decode.setAttribute('aria-busy',String(flag));startCamera.disabled=flag;}
  function resetResult(){payload=null;content.hidden=true;value.value='';result.hidden=true;result.replaceChildren();$('qr-type').textContent='';$('qr-advice').textContent='';}
  function removeImage(){ready=false;decode.disabled=true;preview.hidden=true;image.removeAttribute('src');filename.textContent='';if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}}
  function reset(){statusMode='image';selection++;removeImage();resetResult();input.value='';setStatus();}
  clear.addEventListener('click',reset);
  input.addEventListener('change',async()=>{
    statusMode='image';const token=++selection;removeImage();resetResult();setStatus();const file=input.files[0];if(!file)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||!file.size||file.size>8*1024*1024){input.value='';setStatus('Please choose a PNG, JPG or WebP image under 8 MB.',true);return;}
    objectURL=URL.createObjectURL(file);image.src=objectURL;
    try{await image.decode();if(token!==selection)return;
      if(image.naturalWidth*image.naturalHeight>16000000){removeImage();input.value='';setStatus('Image is too large. Crop it to a smaller area and try again.',true);return;}
      ready=true;preview.hidden=false;filename.textContent=file.name;decode.disabled=false;setStatus('Image ready. Select Decode QR code to begin.');
    }catch(_){if(token!==selection)return;removeImage();input.value='';setStatus('This image could not be opened. Try a different QR image.',true);}
  });
  function loadDecoder(){
    if(typeof window.jsQR==='function')return Promise.resolve(window.jsQR);
    if(libraryPromise)return libraryPromise;
    libraryPromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src=new URL('vendor/jsqr-1.4.0/jsQR.js',document.baseURI).href;script.async=true;script.referrerPolicy='no-referrer';
      const fail=()=>{clearTimeout(timer);script.remove();reject(new Error('QR decoder unavailable'));};
      const timer=setTimeout(fail,25000);
      script.onload=()=>{clearTimeout(timer);if(typeof window.jsQR==='function')resolve(window.jsQR);else fail();};script.onerror=fail;document.head.append(script);
    }).catch(error=>{libraryPromise=null;throw error;});return libraryPromise;
  }
  function canvasForImage(){
    const canvas=document.createElement('canvas');const scale=Math.min(1,2400/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Canvas unavailable');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);return {canvas,ctx};
  }
  async function readQR(){
    const {canvas,ctx}=canvasForImage();
    if(typeof window.BarcodeDetector==='function'){
      try{
        const detector=new window.BarcodeDetector({formats:['qr_code']});
        const codes=await detector.detect(canvas);
        if(codes.length>1)return {multiple:true};
        if(codes.length===1&&typeof codes[0].rawValue==='string'&&codes[0].rawValue.length)return {raw:codes[0].rawValue};
      }catch(_){/* native decoding unavailable; use fallback */}
    }
    setStatus('Loading QR decoder...');const fn=await loadDecoder();setStatus('Reading QR code...');
    // Yield to allow progress to render before bounded pixel processing.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
    const code=fn(pixels.data,pixels.width,pixels.height,{inversionAttempts:'attemptBoth'});
    return code&&typeof code.data==='string'&&code.data.length?{raw:code.data}:{};
  }
  function showContent(){
    if(payload===null)return;content.hidden=false;value.value=payload;let kind,advice;
    result.hidden=true;result.replaceChildren();
    const raw=payload.trim();
    if(/^https?:\/\//i.test(raw)){
      kind='Web link';advice='Inspect the hostname and warnings below. This does not check live reputation or prove that the link is safe.';
      renderResult(result,ScamShield.scanURL(raw),'url');
    }else if(/^000201|^000202|^(?:duitnow|paynow|upi|bitcoin|ethereum):/i.test(raw)){
      kind='Possible payment instructions';advice='Payment information cannot be verified here. Confirm the recipient and amount in your official banking app.';
    }else if(/^WIFI:/i.test(raw)){
      kind='Wi-Fi configuration';advice='Do not connect to unfamiliar networks or share network credentials. This content is not verified.';
    }else if(/^[a-z][a-z\d+.-]*:/i.test(raw)){
      kind='Other action or link type';advice='This may trigger an action in another app. ScamShield does not execute or verify it. Do not act on unfamiliar instructions.';
    }else{
      kind='Text or other data';advice='This is not a recognized web link. Its meaning and safety have not been verified. Do not follow unfamiliar instructions.';
    }
    $('qr-type').textContent=t(kind);$('qr-advice').textContent=t(advice);
  }
  decode.addEventListener('click',async()=>{
    if(!ready||busy)return;statusMode='image';const token=selection;setBusy(true);resetResult();setStatus('Reading QR code...');
    try{
      const found=await readQR();if(token!==selection)return;
      if(found.multiple)setStatus('More than one QR code found. Crop to a single code and try again.',true);
      else if(!found.raw)setStatus('No readable QR code found. Crop to one clear code and try again.',true);
      else if(found.raw.length>10000)setStatus('QR contents exceed the supported length. Do not act on them without independent verification.',true);
      else{payload=found.raw;showContent();setStatus('QR code decoded. Review the contents before taking action.');}
    }catch(_){if(token===selection)setStatus('The QR decoder could not finish. Check your internet connection or try a different browser.',true);}
    finally{setBusy(false);}
  });
  // Camera access is explicitly requested. The token cancels pending permissions and stale frame results.
  function stopCamera(message='',error=false){
    if(!cameraActive)return;
    cameraActive=false;cameraToken++;clearTimeout(scanTimer);scanTimer=null;
    if(stream){stream.getTracks().forEach(track=>track.stop());stream=null;}
    video.pause();video.srcObject=null;cameraView.hidden=true;stopButton.hidden=true;setBusy(false);
    setStatus(message,error);
  }
  function cameraStillActive(token){return cameraActive&&token===cameraToken;}
  async function startLive(){
    if(busy)return;
    statusMode='camera';
    if(!window.isSecureContext||!navigator.mediaDevices||typeof navigator.mediaDevices.getUserMedia!=='function'){
      setStatus('Camera access is unavailable here. Open ScamShield on HTTPS or localhost, or upload an image.',true);return;
    }
    reset();statusMode='camera';cameraActive=true;const token=++cameraToken;setBusy(true);stopButton.hidden=false;
    setStatus('Waiting for camera permission...');
    try{
      const acquired=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
      if(!cameraStillActive(token)){acquired.getTracks().forEach(track=>track.stop());return;}
      stream=acquired;stream.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(cameraStillActive(token))stopCamera('Camera stopped. You can start again or upload an image.');}));
      video.srcObject=stream;cameraView.hidden=false;await video.play();
      if(!cameraStillActive(token))return;
      let native=null, fallback=null;
      if(typeof window.BarcodeDetector==='function'){
        try{native=new window.BarcodeDetector({formats:['qr_code']});}catch(_){native=null;}
      }
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx)throw new Error('Canvas unavailable');
      async function tick(){
        if(!cameraStillActive(token))return;
        try{
          if(video.readyState>=2&&video.videoWidth&&video.videoHeight){
            const scale=Math.min(1,1600/Math.max(video.videoWidth,video.videoHeight));
            const w=Math.max(1,Math.round(video.videoWidth*scale)),h=Math.max(1,Math.round(video.videoHeight*scale));
            if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
            ctx.drawImage(video,0,0,w,h);let found=null,multiple=false;
            if(native){
              try{const codes=await native.detect(canvas);if(!cameraStillActive(token))return;multiple=codes.length>1;if(codes.length===1)found=codes[0].rawValue;}
              catch(_){native=null;}
            }
            // Native support alone does not guarantee a result; try the local decoder on a miss.
            if(!multiple&&!(typeof found==='string'&&found.length)){
              if(!fallback){setStatus('Loading QR decoder...');fallback=await loadDecoder();if(!cameraStillActive(token))return;}
              const px=ctx.getImageData(0,0,w,h);const code=fallback(px.data,w,h,{inversionAttempts:'attemptBoth'});if(code)found=code.data;
            }
            if(!cameraStillActive(token))return;
            if(multiple){setStatus('Only one QR code at a time, please.',true);}
            else if(typeof found==='string'&&found.length){
              if(found.length>10000){stopCamera('QR contents exceed the supported length. Do not act on them without independent verification.',true);return;}
              payload=found;stopCamera('QR code decoded. Camera stopped. Review the contents before taking action.');showContent();return;
            }else setStatus('Camera is on. Hold one QR code steady in view.');
          }
          if(cameraStillActive(token))scanTimer=setTimeout(tick,350);
        }catch(_){if(cameraStillActive(token))stopCamera('The camera or QR decoder could not start. Check permissions, internet access or use image upload.',true);}
      }
      setStatus('Camera is on. Hold one QR code steady in view.');tick();
    }catch(error){
      if(!cameraStillActive(token))return;
      const message=error.name==='NotAllowedError'||error.name==='SecurityError'?'Camera permission was denied. Allow camera access in your browser or upload an image.':error.name==='NotFoundError'?'No available camera was found. Connect a camera or upload an image.':'The camera or QR decoder could not start. Check permissions, internet access or use image upload.';
      stopCamera(message,true);
    }
  }
  startCamera.addEventListener('click',startLive);
  stopButton.addEventListener('click',()=>stopCamera('Camera stopped. You can start again or upload an image.'));
  window.addEventListener('hashchange',()=>{if(location.hash!=='#qr'&&location.hash!=='#main')stopCamera('Camera stopped. You can start again or upload an image.');});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCamera('Camera stopped. You can start again or upload an image.');});
  window.addEventListener('pagehide',()=>stopCamera());
  document.addEventListener('scamshield-language-change',()=>{setStatus(statusKey,statusError);if(payload!==null)showContent();});
  window.addEventListener('pageshow',event=>{if(event.persisted&&!busy)reset();});
  window.addEventListener('pagehide',reset);
})();
