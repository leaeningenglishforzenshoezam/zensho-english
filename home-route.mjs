import {pad,position,total} from './road-core.mjs';
import {modes} from './daily-ten.mjs';

// Only describe the destination selected by todayPractice. Full progress is on the map.
export function homeView(d){
  const {r,s,i,boss,complete,retry,done}=d;
  if(complete)return {heading:r.level+'級',label:'全ステージクリア',action:'ロードマップを見る',icon:'flag'};
  if(boss){
    const {area}=position(r),fight=r.bosses[area]?.fight;
    const review=fight?.winner==='player';
    return {heading:'エリア '+pad(area+1),label:review?'最終確認':'ボス戦',
      action:!fight?'ボスに挑む':fight.winner==='enemy'?'再挑戦する':'続きから',
      icon:review?'check':'battle'};
  }
  const heading='今日の10問';
  if(!retry&&!total(s)){
    if(s.exam?.length)return {heading,label:'飛び級テスト',action:d.action,icon:'flag'};
    if(s.seen<10)return {heading,label:'単語カード',action:s.seen?'続きから':'はじめる',icon:'cards'};
  }
  return {
    heading:retry?'解き直し':heading,
    label:i===3?'大問9　空所補充':modes[i].label,
    action:retry?s.retry.length+'問を解き直す':done?d.action:'はじめる',
    icon:['en','ja','listen','sentence'][i]
  };
}
