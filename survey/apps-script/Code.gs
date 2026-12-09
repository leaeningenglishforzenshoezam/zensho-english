const SURVEY = {
  "id": "dec2026",
  "start": "2026-12-09T00:00:00+09:00",
  "end": "2026-12-19T00:00:00+09:00",
  "reward": 10,
  "groups": [
    "あなたについて",
    "ゴイモンの使い方",
    "学習効果・ゴイモンの価値",
    "今後のゴイモンについて",
    "ゴイモンへの意見"
  ],
  "questions": [
    {
      "id": "pref",
      "group": 0,
      "title": "通っている学校の都道府県を教えてください。",
      "type": "select",
      "options": [
        "北海道",
        "青森県",
        "岩手県",
        "宮城県",
        "秋田県",
        "山形県",
        "福島県",
        "茨城県",
        "栃木県",
        "群馬県",
        "埼玉県",
        "千葉県",
        "東京都",
        "神奈川県",
        "新潟県",
        "富山県",
        "石川県",
        "福井県",
        "山梨県",
        "長野県",
        "岐阜県",
        "静岡県",
        "愛知県",
        "三重県",
        "滋賀県",
        "京都府",
        "大阪府",
        "兵庫県",
        "奈良県",
        "和歌山県",
        "鳥取県",
        "島根県",
        "岡山県",
        "広島県",
        "山口県",
        "徳島県",
        "香川県",
        "愛媛県",
        "高知県",
        "福岡県",
        "佐賀県",
        "長崎県",
        "熊本県",
        "大分県",
        "宮崎県",
        "鹿児島県",
        "沖縄県",
        "その他・海外",
        "回答しない"
      ]
    },
    {
      "id": "grade",
      "group": 0,
      "title": "現在の学年を教えてください。",
      "type": "single",
      "options": [
        "高校1年生",
        "高校2年生",
        "高校3年生",
        "その他",
        "回答しない"
      ]
    },
    {
      "id": "school",
      "group": 0,
      "title": "市立高田商業高校に在籍していますか？",
      "type": "single",
      "options": [
        "はい",
        "いいえ",
        "回答しない"
      ]
    },
    {
      "id": "level",
      "group": 0,
      "title": "現在、何級の合格を目指していますか？",
      "type": "single",
      "options": [
        "全商英検1級",
        "全商英検2級",
        "両方",
        "特に目指していない"
      ]
    },
    {
      "id": "source",
      "group": 0,
      "title": "ゴイモンをどこで知りましたか？",
      "type": "single",
      "options": [
        "学校の先生",
        "友達",
        "インターネット検索",
        "Instagram",
        "note",
        "その他のSNS",
        "その他",
        "覚えていない"
      ]
    },
    {
      "id": "frequency",
      "group": 1,
      "title": "最近1週間で何日くらいゴイモンを使いましたか？",
      "type": "single",
      "options": [
        "6〜7日",
        "4〜5日",
        "2〜3日",
        "1日",
        "0日",
        "今回初めて"
      ]
    },
    {
      "id": "duration",
      "group": 1,
      "title": "使う日は合計でどのくらい利用していますか？",
      "type": "single",
      "options": [
        "5分未満",
        "5分以上10分未満",
        "10分以上20分未満",
        "20分以上30分未満",
        "30分以上60分未満",
        "1時間以上",
        "ほとんど利用していない"
      ]
    },
    {
      "id": "materials",
      "group": 1,
      "title": "ゴイモン以外に全商英検対策で何を使っていますか？",
      "type": "multi",
      "options": [
        "学校のプリント",
        "市販の単語帳・問題集",
        "全商英検の過去問",
        "他の英語学習アプリ",
        "動画",
        "ChatGPTなどの生成AI",
        "その他",
        "特に使っていない"
      ],
      "exclusive": "特に使っていない"
    },
    {
      "id": "features",
      "group": 1,
      "title": "よく利用している機能は何ですか？",
      "type": "multi",
      "options": [
        "単語の一覧学習",
        "単語テスト（英語→日本語）",
        "単語テスト（日本語→英語）",
        "音声から意味を選ぶテスト",
        "まとまりで覚える英語表現",
        "アクセント（大問1）",
        "空所補充（大問9）",
        "言い換え（大問11）",
        "並び替え（大問12）",
        "苦手克服・復習",
        "過去問の得点記録",
        "デイリーミッション",
        "ゴイモンの育成・進化",
        "ガチャ",
        "クエスト",
        "ダンジョン",
        "特になし"
      ],
      "exclusive": "特になし"
    },
    {
      "id": "change",
      "group": 2,
      "title": "使い始めて、英語を勉強する時間や頻度は変わりましたか？",
      "type": "single",
      "options": [
        "かなり増えた",
        "少し増えた",
        "変わらない",
        "少し減った",
        "かなり減った",
        "わからない"
      ]
    },
    {
      "id": "impact",
      "group": 2,
      "title": "ゴイモンを使って、次のようなことを感じましたか？",
      "type": "matrix",
      "options": [
        "全くそう思わない",
        "あまりそう思わない",
        "どちらともいえない",
        "ややそう思う",
        "とてもそう思う",
        "わからない・利用していない"
      ],
      "rows": [
        "覚えている英単語や熟語が増えた",
        "英文法への理解が深まった",
        "過去問が解きやすくなった",
        "検定に合格する自信がついた",
        "英語の勉強に取りかかりやすくなった",
        "英語の勉強が楽しくなった",
        "苦手な問題にも取り組むようになった",
        "繰り返し勉強するようになった"
      ]
    },
    {
      "id": "game",
      "group": 2,
      "title": "次の機能は英語を勉強するきっかけになっていますか？",
      "type": "matrix",
      "options": [
        "全くなっていない",
        "あまりなっていない",
        "どちらともいえない",
        "少しなっている",
        "とてもなっている",
        "利用したことがない・わからない"
      ],
      "rows": [
        "育成・進化",
        "ガチャ・ゴイモン集め",
        "ほしのかけら集め",
        "デイリーミッション",
        "クエスト",
        "ダンジョン"
      ]
    },
    {
      "id": "without",
      "group": 2,
      "title": "ゴイモンがなかったら、今と同じくらい英語を勉強していたと思いますか？",
      "type": "single",
      "options": [
        "今よりも勉強していた",
        "同じくらい",
        "今より少し少なかった",
        "今よりかなり少なかった",
        "ほとんど勉強していなかった",
        "わからない"
      ]
    },
    {
      "id": "strength",
      "group": 2,
      "title": "ゴイモンの良いところは何だと思いますか？",
      "type": "multi",
      "options": [
        "無料で使える",
        "全商英検に特化",
        "スマホで手軽に勉強できる",
        "ゲーム感覚で勉強できる",
        "問題や教材が充実",
        "苦手を復習できる",
        "成長を実感できる",
        "その他",
        "特にない"
      ],
      "exclusive": "特にない"
    },
    {
      "id": "friction",
      "group": 3,
      "title": "不便に感じること・あまり使わない理由はありますか？",
      "type": "multi",
      "options": [
        "時間がない・開くのを忘れる",
        "何を学べばよいかわからない",
        "画面が見づらい・操作しにくい",
        "解説が少ない",
        "問題が簡単すぎる",
        "問題が難しすぎる",
        "同じ問題が多い",
        "動作が遅い・不具合",
        "ゲームのルールがわかりにくい",
        "紙の教材の方が使いやすい",
        "ゲームに興味がない",
        "その他",
        "特にない"
      ],
      "exclusive": "特にない"
    },
    {
      "id": "future",
      "group": 3,
      "title": "全商英検以外にどのような学習内容があれば使いたいですか？",
      "type": "multi",
      "options": [
        "実用英検3級",
        "実用英検準2級・準2級プラス",
        "実用英検2級",
        "実用英検準1級以上",
        "TOEIC",
        "学校の定期テスト",
        "大学入試英語",
        "基礎英文法",
        "日常英会話",
        "ビジネス英語",
        "簿記など英語以外の検定",
        "その他",
        "特にない"
      ],
      "exclusive": "特にない"
    },
    {
      "id": "premium",
      "group": 3,
      "title": "基本的な学習機能を無料で維持したうえで、次のような追加機能が有料で提供される場合、どれに魅力を感じますか？（3つまで選択可）",
      "type": "multi",
      "options": [
        "AIによる自分の苦手分野の分析",
        "AIによる自分専用の学習計画の作成",
        "AIによる英作文の添削",
        "オリジナルの模擬試験",
        "より詳しい問題解説",
        "実用英検など、新しい検定の対策教材",
        "特別なクエストやダンジョン",
        "ゴイモンの見た目のカスタマイズ",
        "複数端末での学習データの共有・バックアップ",
        "特に魅力を感じるものはない",
        "その他"
      ],
      "max": 3,
      "exclusive": "特に魅力を感じるものはない"
    },
    {
      "id": "payment",
      "group": 3,
      "title": "自分が魅力を感じる追加機能が有料で提供される場合、利用したいと思いますか？",
      "type": "single",
      "options": [
        "内容や価格によっては、自分で購入したい",
        "内容や価格によっては、保護者に相談したい",
        "学校が提供してくれるなら利用したい",
        "魅力を感じても、無料の機能だけで十分",
        "わからない"
      ]
    },
    {
      "id": "recommend",
      "group": 4,
      "title": "友達や後輩にゴイモンをおすすめしたいですか？（0＝全くすすめない、10＝強くすすめる）",
      "type": "single",
      "options": [
        "0",
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9",
        "10",
        "わからない"
      ]
    },
    {
      "id": "loss",
      "group": 4,
      "title": "もしゴイモンが使えなくなったらどう感じますか？",
      "type": "single",
      "options": [
        "とても困る",
        "少し困る",
        "特に困らない",
        "わからない"
      ]
    },
    {
      "id": "comment",
      "group": 4,
      "title": "良かった点、改善してほしい点、追加してほしい機能などを教えてください。（任意）",
      "type": "text",
      "options": [],
      "optional": true
    }
  ]
};
function validateAnswers(a){
 if(!a||typeof a!=='object'||Array.isArray(a))throw Error('invalid answers');
 const clean={};
 for(const q of SURVEY.questions){const v=a[q.id];if(q.type==='text'){if(v!==undefined&&(typeof v!=='string'||v.length>500))throw Error(q.id);clean[q.id]=(v||'').trim();continue;}
 if(q.type==='multi'){if(!Array.isArray(v)||!v.length||v.length>(q.max||q.options.length)||new Set(v).size!==v.length||v.some(x=>!q.options.includes(x))||(v.includes(q.exclusive)&&v.length!==1))throw Error(q.id);clean[q.id]=v.slice();}
 else if(q.type==='matrix'){if(!Array.isArray(v)||v.length!==q.rows.length||v.some(x=>!q.options.includes(x)))throw Error(q.id);clean[q.id]=v.slice();}
 else {if(!q.options.includes(v))throw Error(q.id);clean[q.id]=v;}
 }return clean;
}

const NAMES=['01_ダッシュボード','02_回答データ','03_利用者属性','04_教育的効果','05_機能評価','06_事業分析','07_自由記述'];
function columns(){const c=[{id:'timestamp',name:'回答日時'},{id:'id',name:'送信ID'}];for(const q of SURVEY.questions){if(q.type==='multi')for(const o of q.options)c.push({id:q.id,name:q.title+'｜'+o,option:o});else if(q.type==='matrix')q.rows.forEach((r,i)=>c.push({id:q.id,name:r,row:i}));else c.push({id:q.id,name:q.title});}return c;}
function sheet(){const id=PropertiesService.getScriptProperties().getProperty('SURVEY_SHEET_ID');if(!id)throw Error('run setupSurvey first');return SpreadsheetApp.openById(id);}
function letter(n){let s='';while(n){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26);}return s;}
function setupSurvey(){const props=PropertiesService.getScriptProperties();let ss;if(props.getProperty('SURVEY_SHEET_ID'))ss=sheet();else{ss=SpreadsheetApp.create('GOIMON 2026年12月 利用者アンケート');props.setProperty('SURVEY_SHEET_ID',ss.getId());}
 const tabs=NAMES.map(n=>ss.getSheetByName(n)||ss.insertSheet(n));const raw=tabs[1],cs=columns();if(raw.getMaxColumns()<cs.length)raw.insertColumnsAfter(raw.getMaxColumns(),cs.length-raw.getMaxColumns());if(raw.getLastRow()===0){raw.getRange(1,1,1,cs.length).setValues([cs.map(c=>c.name)]);raw.setFrozenRows(1);raw.getRange(1,1,1,cs.length).setBackground('#286b59').setFontColor('white').setWrap(true);}
 const range=c=>"'"+NAMES[1]+"'!"+letter(c)+ "2:"+letter(c);
 const col=id=>cs.findIndex(c=>c.id===id)+1;
 const dashboard=tabs[0];dashboard.clear();dashboard.getRange('A1:B8').setValues([['GOIMON 利用者アンケート','集計（回答者ベース）'],['総回答数','=COUNTA('+range(2)+')'],['週4日以上','=COUNTIF('+range(col('frequency'))+',"6〜7日")+COUNTIF('+range(col('frequency'))+',"4〜5日")'],['学習量が増えた','=COUNTIF('+range(col('change'))+',"かなり増えた")+COUNTIF('+range(col('change'))+',"少し増えた")'],['高田商業（はい）','=COUNTIF('+range(col('school'))+',"はい")'],['他校（いいえ）','=COUNTIF('+range(col('school'))+',"いいえ")'],['週4日以上の割合','=IFERROR(B3/B2,0)'],['学習量増加の割合','=IFERROR(B4/B2,0)']]);dashboard.getRange('B7:B8').setNumberFormat('0.0%');
 const rec=range(col('recommend')),pref=range(col('pref'));dashboard.getRange('A9:B12').setValues([['回答者の都道府県数','=IFERROR(COUNTUNIQUE(FILTER('+pref+','+pref+'<>"",'+pref+'<>"回答しない",'+pref+'<>"その他・海外")),0)'],['推奨度（NPS）','=IFERROR(ROUND(100*(COUNTIF('+rec+',9)+COUNTIF('+rec+',10)-COUNTIFS('+rec+',">=0",'+rec+',"<=6",'+rec+',"<>"))/(COUNTIFS('+rec+',">=0",'+rec+',"<=10",'+rec+',"<>")),1),"")'],['NPS有効回答数','=COUNTIFS('+rec+',">=0",'+rec+',"<=10",'+rec+',"<>")'],['割合の分母','全回答者数（NPSは有効回答者）']]);dashboard.setColumnWidth(1,250);dashboard.setColumnWidth(2,220);dashboard.getRange('A1:B1').setBackground('#286b59').setFontColor('white').setFontWeight('bold');dashboard.setFrozenRows(1);
 const types={2:['pref','grade','school','level','source','frequency','duration','materials'],3:['change','impact','without'],4:['features','game','strength','friction'],5:['future','premium','payment','recommend','loss']};
 const esc=s=>'"'+s.replace(/"/g,'""')+'"';
 for(const [idx,ids] of Object.entries(types)){const tab=tabs[Number(idx)];tab.clear();const rows=[['質問・項目','選択肢','全体人数','割合（全回答者）','自校人数','他校人数']];for(const q of SURVEY.questions.filter(x=>ids.includes(x.id))){const cols=cs.map((c,i)=>({...c,n:i+1})).filter(c=>c.id===q.id);for(const c of cols){for(const o of q.type==='multi'?[c.option]:q.options){const condition=q.type==='multi'?'1':esc(o),r=range(c.n),school=range(col('school')),n=rows.length+1;rows.push([q.type==='matrix'?c.name:q.title,o,'=COUNTIF('+r+','+condition+')','=IFERROR(C'+n+'/COUNTA('+range(2)+'),0)','=COUNTIFS('+r+','+condition+','+school+',"はい")','=COUNTIFS('+r+','+condition+','+school+',"いいえ")']);}}}if(tab.getMaxRows()<rows.length)tab.insertRowsAfter(tab.getMaxRows(),rows.length-tab.getMaxRows());tab.getRange(1,1,rows.length,6).setValues(rows);tab.getRange(2,4,rows.length-1,1).setNumberFormat('0.0%');tab.setFrozenRows(1);tab.setColumnWidth(1,340);tab.setColumnWidth(2,250);tab.getRange(1,1,1,6).setBackground('#286b59').setFontColor('white');}
 tabs[6].clear();tabs[6].getRange('A1').setValue('自由記述（外部公開前に個人情報を確認）');tabs[6].getRange('A2').setFormula('=IFERROR(FILTER('+range(col('comment'))+','+range(col('comment'))+'<>""),"")');tabs[6].setColumnWidth(1,650);
 console.log(ss.getUrl());return ss.getUrl();}
function result(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);}
function doPost(e){let lock;try{if(!e||!e.postData||e.postData.contents.length>24000)return result({ok:false,error:'invalid'});const p=JSON.parse(e.postData.contents);if(p.survey!==SURVEY.id||p.consent!==true||typeof p.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.id))return result({ok:false,error:'invalid'});const a=validateAnswers(p.answers);lock=LockService.getScriptLock();lock.waitLock(15000);const raw=sheet().getSheetByName(NAMES[1]);const last=raw.getLastRow();if(last>1&&raw.getRange(2,2,last-1,1).createTextFinder(p.id).matchEntireCell(true).findNext())return result({ok:true,survey:SURVEY.id,id:p.id});if(Date.now()<Date.parse(SURVEY.start)||Date.now()>=Date.parse(SURVEY.end))return result({ok:false,error:'closed'});const safe=s=>typeof s==='string'&&/^[\s]*[=+\-@]/.test(s)?"'"+s:s;const values=columns().map(c=>c.id==='timestamp'?new Date():c.id==='id'?p.id:c.option!==undefined?Number(a[c.id].includes(c.option)):c.row!==undefined?a[c.id][c.row]:safe(a[c.id]));raw.appendRow(values);SpreadsheetApp.flush();return result({ok:true,survey:SURVEY.id,id:p.id});}catch(err){return result({ok:false,error:'invalid_or_unavailable'});}finally{if(lock&&lock.hasLock())lock.releaseLock();}}
