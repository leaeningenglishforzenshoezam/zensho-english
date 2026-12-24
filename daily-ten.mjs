export const modes = [
  {key:'quiz_enja', label:'英語 → 日本語', short:'英→日', growth:'addQuizEnJaCorrect'},
  {key:'quiz_jaen', label:'日本語 → 英語', short:'日→英', growth:'addQuizJaEnCorrect'},
  {key:'audio_quiz', label:'音声 → 日本語', short:'音→日', growth:'addAudioMeaningCorrect'},
  {key:'sentence', label:'大問9｜短文空所補充', short:'大問9', growth:'addSentenceCorrect'}
];
import {grade,road,position,empty,required,next,total,shuffled,order,stageLink,bossLink,route,pad} from './road-core.mjs';
export function todayPractice(){
  const r=road(),pos=position(r),{n,type,area}=pos,s=r.stages[n]||empty(r.level,n);
  const i=next(s),done=i<0?10:s.rows[i].length,mode=modes[Math.max(i,0)];
  const boss=type==='boss',complete=type==='end',retry=s.retry.length>0;
  const url=boss?bossLink(area):complete?'roadmap.html':stageLink(n,s);
  if(!boss&&!complete&&!retry&&s.exam?.length&&!total(s)){
    return {r,n,s,i,done,complete,boss,retry,level:r.level,url,key:mode.key,category:window.LearningCategories?.getCategory(mode.key),
      label:'飛び級テストの続き',reason:'10問連続で正解すると、このステージをクリアできます。',action:'残り'+s.exam.length+'問を解く'};
  }
  const label=complete?'全エリアをクリア！':boss?'エリア '+pad(area+1)+'　ボス戦':retry?mode.short+'の解き直し':total(s)||s.seen===10?mode.label:'まずは10語を覚えよう';
  const reason=complete?'マップから復習できます。':boss?'直近50語から4形式で12問。正解した分だけ前に進めます。':retry?'間違えた問題にすべて正解すると、次に進めます。':required(s)>=0?'この10問を終えたら、間違えた問題だけ解き直そう。':'同じ10語を4つの形式で練習します。日付が変わっても途中から再開できます。';
  const action=complete?'マップを見る':boss?'ボスに挑む':retry?'残り'+s.retry.length+'問を解き直す':done?'残り'+(10-done)+'問を解く':total(s)||s.seen===10?'10問を始める':s.seen?'カードの続きから':'単語カードを開く';
  return {r,n,s,i,done,complete,boss,retry,level:r.level,url,key:mode.key,category:window.LearningCategories?.getCategory(mode.key),label,reason,action};
}
export function bank(level){
  const all=window['WORDS_'+level+'KYU'];
  const sentences=level==='1'?[...window.SENTENCE_FIXED_1KYU_B]:[...window.SENTENCE_FIXED_2KYU];
  if(level==='2')sentences.push(
    {answer:'degree', en:'After four years at university, she earned a （　） in economics.',ja:'彼女は大学で4年間学び、経済学の学位を取得した。',choices:['degree','price','receipt','seat']},
    {answer:'instead', en:'The last train had already left, so we took a taxi （　）.', ja:'終電がすでに出ていたので、代わりにタクシーに乗った。',choices:['instead','either','yet','ago']}
  );
  const byAnswer=new Map(sentences.map(q=>[q.answer.toLowerCase(),q]));
  return all.map((w,id)=>({...w,id,example:byAnswer.get(w.en.toLowerCase())||byAnswer.get(w.en.toLowerCase()+'s')}));
}
export function sequence(s,step,words){
  return order(s,step).map(id=>words[id]);
}
export function question(s,step,words,index){
  const w=sequence(s,step,words)[index];
  return item(w,step,words,Number(s.day.replaceAll('-','')));
}
export function item(w,step,words,salt){
  const seed=salt+w.id*971+step*2341;
  if(step===3){
    const q=w.example;
    return {w, prompt:q.en, answer:q.choices.find(c=>c.toLowerCase()===q.answer.toLowerCase()),
      choices:shuffled(q.choices,seed), note:[q.ja,q.note].filter(Boolean).join(' ')};
  }
  const field=step===1?'en':'ja', answer=w[field];
  const pool=shuffled(words.filter(x=>x.en!==w.en&&x.ja!==w.ja),seed+15);
  const avoid=new Set(w.ja.split(/[、／,]/));
  const options=[answer];
  for(const x of [...pool.filter(x=>x.pos===w.pos),...pool]){
    if(!options.includes(x[field])&&!x.ja.split(/[、／,]/).some(v=>avoid.has(v)))options.push(x[field]);
    if(options.length===4)break;
  }
  return {w, prompt:step===2?'':step===1?w.ja:w.en, answer, choices:shuffled(options,seed)};
}
