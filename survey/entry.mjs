const ID='dec2026', key='goimon.survey.'+ID, end=Date.parse('2026-12-19T00:00:00+09:00'), start=Date.parse('2026-12-09T00:00:00+09:00');
const surveyURL=new URL('../survey.html',import.meta.url);
const configURL=new URL('./config.js',import.meta.url);
let loaded;
function config(){return loaded ||= new Promise(resolve=>{if(window.GOIMON_SURVEY_FORM_URL!==undefined)return resolve();const s=document.createElement('script');s.src=configURL;s.onload=resolve;s.onerror=resolve;document.head.append(s);});}
export function configured(){return /^https:\/\/(?:forms\.gle\/[A-Za-z0-9_-]+|docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/(?:e\/)?[A-Za-z0-9_-]+\/viewform)(?:[?#][^\s]*)?$/.test(window.GOIMON_SURVEY_FORM_URL||'');}
export function active(){return configured()&&Date.now()>=start&&Date.now()<end;}
function get(s){try{return localStorage.getItem(key+s);}catch{return null;}}
function put(s,v){try{localStorage.setItem(key+s,v);return true;}catch{return false;}}
export function completed(){return !!get('.claimed');}
export async function addNotice(dialog,day){await config();if(!active()||completed()||!dialog.open)return;
 const stage=day>='2026-12-16'?'last':'first';if(get('.notice.'+stage)||!put('.notice.'+stage,'1'))return;
 const section=document.createElement('section');section.className='goimon-survey-notice';
 section.style.cssText='padding:12px;margin:0 0 14px;border:1px solid #b4cbb4;border-radius:12px;background:#eff6e9;color:#234333;text-align:center';
 const title=document.createElement('strong');title.textContent='期間限定｜ゴイモン改善アンケート';
 const p=document.createElement('p');p.style.cssText='margin:6px 0;color:#234333';p.textContent='12/18まで・約5分・回答は任意';
 const reward=document.createElement('p');reward.style.cssText='margin:6px 0;font-weight:bold;color:#805700';reward.append('回答後に',document.createElement('wbr'));const rewardText=document.createElement('span');rewardText.style.display='inline-block';rewardText.textContent='ほしのかけら10個プレゼント！';reward.append(rewardText);
 const link=document.createElement('a');link.href=surveyURL;link.textContent='アンケートに回答する';link.style.cssText='display:block;padding:10px;border-radius:8px;color:white;background:#286b59;text-decoration:none;font-weight:bold';
 section.append(title,p,reward,link);dialog.prepend(section);
}
export async function newsControl(detail){await config();const p=document.createElement('p');if(completed()){p.textContent='回答済みです。ご協力ありがとうございました！';const a=document.createElement('a');a.href=surveyURL;a.textContent='報酬の確認';detail.append(p,a);}else if(active()){const a=document.createElement('a');a.href=surveyURL;a.textContent='アンケートに回答する';detail.append(a);}else{p.textContent=Date.now()>=end?'受付は終了しました。':'受付準備中です。';detail.append(p);}}
