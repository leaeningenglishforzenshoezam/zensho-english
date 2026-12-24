import assert from 'node:assert/strict';
global.window=global;
global.addEventListener=()=>{};
const voices=[{name:'Compact',lang:'en-US',default:true},{name:'Neural',lang:'ja-JP'},
  {name:'Enhanced',lang:'en_GB'},{name:'Online (Natural)',lang:'en-US',localService:false}];
let catalog=voices,spoken,saved=null;
global.speechSynthesis={getVoices:()=>catalog,cancel(){},speak(u){spoken=u;}};
global.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
global.localStorage={getItem:()=>saved};
await import('../english-voice.js');
const V=GoimonVoice;
assert.equal(V.selected(),voices[3]);
const pref={id:'en-GB|Enhanced|Enhanced',rate:.9};
assert.equal(V.tune({},pref).lang,'en-GB');
assert.equal(V.tune({},pref).rate,.9);
let failed=0,ended=0;
V.play('import',{fail:()=>failed++});
const old=spoken.onerror;
V.play('project',{end:()=>ended++});old({error:'failed'});
assert.equal(failed,0);assert.equal(spoken.text,'project');
spoken.onstart();spoken.onend();assert.equal(ended,1);
V.play('combine',{fail:()=>failed++});spoken.onerror({error:'synthesis-failed'});assert.equal(failed,1);
voices[2].localService=true;
V.play('permit',{fail:()=>failed++});
spoken.onerror({error:'network'});
assert.equal(spoken.voice,voices[2]);assert.equal(failed,1);
spoken.onend();
catalog=[];
V.play('absolute',{fail:()=>failed++});catalog=voices;
await new Promise(r=>setTimeout(r,250));
assert.equal(spoken.voice,voices[3]);assert.equal(spoken.text,'absolute');V.stop();
catalog=[voices[1]];V.play('permit',{fail:()=>failed++});
await new Promise(r=>setTimeout(r,250));assert.equal(failed,2);
for(const k of [1,2]){
 await import('../accent_'+k+'kyu.js');
 const data=global['ACCENT_'+k+'KYU'];
 for(const row of data){
  const syllables=row.sylRaw.split('-');
  assert.equal(syllables.findIndex(s=>s.includes('ˈ'))+1,row.stress,row.en);
 }
 console.log(k+'級',data.length,'stress markers and answer indices agree');
}
console.log('English quality ranking, manual voice, speed, cancellation, delayed catalog and fallback passed');
