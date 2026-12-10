(()=>{'use strict';
 const $=id=>document.getElementById(id),key='goimon.survey.dec2026.claimed';
 const url=window.GOIMON_SURVEY_FORM_URL||'',configured=/^https:\/\/(?:forms\.gle\/[A-Za-z0-9_-]+|docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/(?:e\/)?[A-Za-z0-9_-]+\/viewform)(?:[?#][^\s]*)?$/.test(url),active=()=>configured&&Date.now()>=Date.parse(SURVEY.start)&&Date.now()<Date.parse(SURVEY.end);
 const status=$('status'),button=$('claim-button'),preview=new URLSearchParams(location.search).get('preview')==='1';
 let busy=false;
 function done(msg){$('intro').hidden=true;$('claim').hidden=true;$('gacha').hidden=false;status.textContent=msg;}
 try{
  if(preview){$('claim').hidden=false;status.textContent='プレビュー：回答送信・報酬付与は行いません。';}
  else if(localStorage.getItem(key)==='1'){done('回答ありがとう！ ほしのかけらは受取済みです。');}
  else if(active()){$('open-survey').href=url;$('open-survey').hidden=false;$('claim').hidden=false;}
  else{$('intro').hidden=true;status.textContent=Date.now()>=Date.parse(SURVEY.end)?'アンケートは終了しました。':'アンケートは準備中です。';}
 }catch(e){status.textContent='端末の保存状態を確認できません。';}
 $('code-form').onsubmit=async e=>{e.preventDefault();if(busy)return;if(preview){status.textContent='プレビュー：報酬は付与されません。';return;}if(!active()){status.textContent='受付期間外です。';return;}busy=true;button.disabled=true;
 try{const amount=await GoimonShop.claimSurveyDec2026($('reward-code').value);try{localStorage.setItem(key,'1');}catch{}done(amount?'回答ありがとう！ ほしのかけら10個を獲得しました。':'回答ありがとう！ 報酬は受取済みです。');window.dispatchEvent(new Event('goimon-wallet-changed'));}
 catch(err){status.textContent=err.message||'受け取りに失敗しました。';}finally{busy=false;button.disabled=false;}};
})();