// Shared English speech preferences. Keep voice objects in memory only:
// the OS can repopulate its catalog after a download or app switch.
(function(root){
  'use strict';
  const key='goimon_english_speech_v2',synth=root.speechSynthesis;
  let settings={id:'',rate:1},voices=[],active,serial=0,timeout,backup;
  try{
    const saved=JSON.parse(root.localStorage.getItem(key));
    if(typeof saved?.id==='string')settings.id=saved.id;
    if([.8,.9,1,1.1].includes(saved?.rate))settings.rate=saved.rate;
  }catch{}
  const locale=v=>v.lang.replaceAll('_','-');
  const id=v=>[locale(v),v.voiceURI||v.name,v.name].join('|');
  function rank(v){
    const n=v.name+' '+(v.voiceURI||'');
    const tier=/Online \(Natural\)|Neural|Premium|高品質|プレミアム|自然な音声/i.test(n)?5:
      /Enhanced|拡張|Natural|高音質|Siri/i.test(n)?4:
      /Google US English|Google UK English/i.test(n)||v.localService===false?3:
      /espeak|flite|compact|Eddy|Flo \(|Grandma|Grandpa|Novelty|Whisper|Bells|Trinoids/i.test(n)?0:2;
    return tier*100+(/^en-US\b/i.test(locale(v))?30:/^en-GB\b/i.test(locale(v))?20:0)+(v.default?5:0);
  }
  function refresh(){
    try{
      const list=synth?.getVoices()||[];
      voices=list.filter(v=>/^en([-_]|$)/i.test(v.lang)).sort((a,b)=>rank(b)-rank(a));
    }catch{voices=[];}
    return voices;
  }
  function selected(options=settings){
    refresh();
    return voices.find(v=>id(v)===options.id)||voices[0]||null;
  }
  function tune(u,options=settings){
    const v=selected(options);
    if(v){u.voice=v;u.lang=locale(v);}
    else u.lang='en-US';
    u.rate=options.rate;u.pitch=1;
    return u;
  }
  function stop(){
    ++serial;clearTimeout(timeout);
    backup?.pause();backup=null;
    if(active){active.onstart=active.onend=active.onerror=null;active=null;}
    try{synth?.cancel();}catch{}
  }
  function play(text,{start,end,fail,options=settings}={}){
    stop();
    const ticket=serial;
    const live=()=>serial===ticket;
    const error=()=>{
      if(!live())return;
      // When auto-selected network speech fails, try a device English voice
      // before falling back to the bundled practice audio.
      const retry=options===settings&&!options.id&&active?.voice?.localService===false&&
        refresh().find(v=>v.localService===true);
      stop();
      if(retry)return play(text,{start,end,fail,options:{...options,id:id(retry)}});
      fail?.();
    };
    if(!synth||!root.SpeechSynthesisUtterance){error();return;}
    const run=()=>{
      if(!live())return;
      try{
        if(!refresh().length && synth.getVoices().length){error();return;}
        const u=tune(new root.SpeechSynthesisUtterance(String(text).trim()),options);
        active=u;
        u.onstart=()=>{if(live()){clearTimeout(timeout);start?.();}};
        u.onend=()=>{if(live()){clearTimeout(timeout);active=null;end?.();}};
        u.onerror=e=>{
          if(!live())return;
          if(['canceled','interrupted'].includes(e.error)){clearTimeout(timeout);active=null;end?.();}
          else error();
        };
        timeout=setTimeout(error,3600);
        synth.speak(u);
      }catch{error();}
    };
    // Preserve the user gesture on iOS. On Chrome the catalog arrives asynchronously.
    if(refresh().length||/iP(hone|ad|od)/.test(root.navigator?.userAgent||''))run();
    else timeout=setTimeout(run,220);
  }
  refresh();
  synth?.addEventListener?.('voiceschanged',refresh);
  root.addEventListener('pagehide',stop);
  // After the answer only, supply the part of speech that a word alone lacks.
  const phrases=new Map(Object.entries({
    import:'to import',export:'to export',decrease:'to decrease',permit:'to permit',
    increase:'to increase',produce:'to produce',refuse:'to refuse',combine:'to combine',
    digest:'to digest',suspect:'to suspect',transfer:'to transfer',graduate:'to graduate',
    separate:'to separate',estimate:'to estimate',project:'a project',contrast:'a contrast',
    content:'the content',progress:'some progress',object:'an object',desert:'a desert',
    discount:'a discount',perfect:'a perfect day'
  }));
  function report(){
    let msg=doc.getElementById('voiceWarning');
    if(!msg){
      msg=doc.createElement('div');msg.id='voiceWarning';msg.setAttribute('role','status');
      doc.body.append(msg);
    }
    msg.textContent='再生できません。音声設定で別の英語音声をお試しください。';
    clearTimeout(msg.timer);msg.timer=setTimeout(()=>msg.remove(),5000);
  }
  function word(text){
    if(!text)return;
    play(text,{fail:async()=>{
      const ticket=serial,lv=root.ACTIVE_LEVEL;
      const i=root['WORDS_'+lv+'KYU']?.findIndex(w=>w.en===text)??-1;
      if(i<0 || !['1','2'].includes(lv))return report();
      try{
        const clips=await (await fetch('audio/daily-ten/'+lv+'-'+(i-i%10)+'.json')).json();
        if(ticket!==serial)return;
        backup=new Audio('data:audio/mpeg;base64,'+clips[i%10]);
        backup.playbackRate=settings.rate;
        await backup.play();
      }catch{if(ticket===serial)report();}
    }});
  }
  function example(container,en){
    const phrase=phrases.get(en);
    if(!phrase)return;
    const btn=doc.createElement('button');
    btn.className='voice-example';btn.type='button';
    btn.textContent='用例を聞く　'+phrase;
    btn.onclick=()=>word(phrase);
    container.append(btn);
  }
  root.GoimonVoice={play,stop,tune,selected,rank,word,example,get rate(){return settings.rate;}};
  const doc=root.document;
  if(!doc)return;
  doc.addEventListener('DOMContentLoaded',()=>{
    const open=doc.getElementById('voiceOpen');
    if(!open)return;
    const panel=doc.createElement('dialog');
    panel.className='voice-settings';panel.setAttribute('aria-labelledby','voiceTitle');
    panel.innerHTML='<h2 id="voiceTitle">英語の読み上げ</h2><label>英語音声<select id="voiceChoice"></select></label><p id="voiceStatus"></p>'+
      '<label>速さ<select id="voiceRate"><option value=".8">ゆっくり（0.8倍）</option><option value=".9">少しゆっくり（0.9倍）</option><option value="1">標準（1倍）</option><option value="1.1">速め（1.1倍）</option></select></label>'+
      '<p>試聴用の英文</p><div lang="en">We need to import more fruit. What an interesting project!</div>'+
      '<button type="button" id="voiceTry">試聴する</button><p id="voiceNote" role="status"></p>'+
      '<div class="voice-actions"><button type="button" id="voiceCancel">戻る</button><button type="button" id="voiceSave">設定を保存</button></div>';
    doc.body.append(panel);
    const $=id=>panel.querySelector('#'+id),choice=$('voiceChoice'),speed=$('voiceRate'),note=$('voiceNote');
    const options=()=>({id:choice.value,rate:Number(speed.value)});
    const describe=()=>{
      const v=selected(options());
      $('voiceStatus').textContent=v?'使用する声　'+v.name+' （'+locale(v)+'）'+(v.localService===false?'　オンライン音声のため、読み上げる英語を音声サービスに送信します。':''):
        '選択できる英語音声がありません。端末の標準音声で試聴するか、英語の音声を追加してください。';
    };
    const rebuild=wanted=>{
      refresh();
      choice.replaceChildren(new Option('自動（高品質な英語音声を優先）',''));
      for(const v of voices)choice.append(new Option(v.name+' · '+locale(v)+(v.localService===false?' · オンライン':''),id(v)));
      choice.value=voices.some(v=>id(v)===wanted)?wanted:'';
      describe();
    };
    open.addEventListener('click',()=>{
      stop();note.textContent='';rebuild(settings.id);
      speed.value=settings.rate<1?String(settings.rate).slice(1):String(settings.rate);
      panel.showModal();
    });
    synth?.addEventListener?.('voiceschanged',()=>{if(panel.open)rebuild(choice.value);});
    choice.onchange=()=>{stop();describe();note.textContent='';};
    $('voiceTry').onclick=()=>{
      note.textContent='音声を準備中…';
      play(panel.querySelector('[lang=en]').textContent,{options:options(),start:()=>note.textContent='試聴中',
        end:()=>note.textContent='',fail:()=>note.textContent='この声を再生できません。別の声をお試しください。'});
    };
    $('voiceSave').onclick=()=>{
      settings=options();
      try{root.localStorage.setItem(key,JSON.stringify(settings));}catch{
        note.textContent='このページでのみ設定を使用します。端末に保存できませんでした。';return;
      }
      panel.close();
    };
    $('voiceCancel').onclick=()=>panel.close();panel.onclose=stop;
  });
})(window);
