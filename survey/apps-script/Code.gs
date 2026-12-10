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
function setupSurvey(){
 const props=PropertiesService.getScriptProperties();
 let ss;if(props.getProperty('SURVEY_SHEET_ID'))ss=sheet();else{ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss)throw Error('本番用のスプレッドシートから拡張機能→Apps Scriptを開いて実行してください。');if(!ss.getName().includes('本番用')||ss.getName().includes('架空'))throw Error('本番用シートから実行してください。');const raw=ss.getSheetByName(NAMES[1]);if(!raw||raw.getLastRow()!==1)throw Error('初回接続は空の本番用シートに限ります。');props.setProperty('SURVEY_SHEET_ID',ss.getId());}
 return buildSurveySpreadsheet(ss);
}
function buildSurveySpreadsheet(ss){
 ss.setSpreadsheetTimeZone('Asia/Tokyo');
 const tabs=NAMES.map(n=>ss.getSheetByName(n)||ss.insertSheet(n)),raw=tabs[1],cs=columns();
 if(raw.getMaxColumns()<cs.length)raw.insertColumnsAfter(raw.getMaxColumns(),cs.length-raw.getMaxColumns());
 const expected=cs.map(c=>c.name);
 if(raw.getLastRow()===0)raw.getRange(1,1,1,cs.length).setValues([expected]);
 else if(JSON.stringify(raw.getRange(1,1,1,cs.length).getValues()[0])!==JSON.stringify(expected))throw Error('既存回答の列構成が異なります。回答を保護するため停止しました。');
 const green='#286b59',dark='#244d3e',pale='#edf4ef',muted='#53675d';
 raw.setFrozenRows(1);raw.setFrozenColumns(2);raw.getRange(1,1,1,cs.length).setBackground(dark).setFontColor('white').setFontWeight('bold').setWrap(true);raw.setRowHeight(1,72);raw.setColumnWidths(1,cs.length,165);raw.setColumnWidth(2,250);
 raw.getRange(2,1,raw.getMaxRows()-1,1).setNumberFormat('yyyy/mm/dd hh:mm');
 const col=id=>cs.findIndex(c=>c.id===id)+1,range=c=>"'"+NAMES[1]+"'!"+letter(c)+"2:"+letter(c),esc=s=>'"'+String(s).replace(/"/g,'""')+'"';
 const dash=tabs[0],dref="'"+NAMES[0]+"'!",controls=[['school','A','在籍校'],['grade','C','学年'],['level','E','目標級'],['pref','G','都道府県']];
 const oldFilters=controls.map(([,c])=>dash.getRange(c+'4').getDisplayValue());
 const selection=c=>dref+'$'+c+'$4';
 function reset(tab){tab.getCharts().forEach(c=>tab.removeChart(c));if(tab.getFilter())tab.getFilter().remove();tab.getBandings().forEach(b=>b.remove());tab.getRange(1,1,tab.getMaxRows(),tab.getMaxColumns()).breakApart();tab.clear();tab.setFrozenRows(0);tab.setFrozenColumns(0);tab.setConditionalFormatRules([]);tab.setHiddenGridlines(true);}
 function title(tab,a,t){tab.getRange(a).merge().setValue(t).setBackground(dark).setFontColor('white').setFontWeight('bold').setFontSize(13).setVerticalAlignment('middle');}
 function header(tab,a){tab.getRange(a).setBackground(green).setFontColor('white').setFontWeight('bold').setWrap(true).setVerticalAlignment('middle');}
 function count(extra=[],skipSchool=false){const args=[range(2),'"<>"'];for(const [id,c] of controls){if(skipSchool&&id==='school')continue;args.push(range(col(id)),'IF('+selection(c)+'="すべて","<>",'+selection(c)+')');}for(const [r,v] of extra)args.push(r,v);return 'COUNTIFS('+args.join(',')+')';}
 const total=count(),own=count([[range(col('school')),'"はい"']],true),other=count([[range(col('school')),'"いいえ"']],true);
 const hits=(id,opts)=>opts.map(o=>count([[range(col(id)),esc(o)]])).join('+');
 const validNps=hits('recommend',Array.from({length:11},(_,i)=>String(i)));
 const filterTests=controls.map(([id,c])=>'IF('+selection(c)+'="すべて",'+range(col(id))+'<>"",'+range(col(id))+'='+selection(c)+')');
 reset(dash);dash.setTabColor(green);dash.setColumnWidths(1,8,120);dash.setColumnWidth(1,165);dash.setColumnWidth(5,165);dash.setRowHeights(1,90,26);
 title(dash,'A1:H1','GOIMON  |  アンケート分析');dash.setRowHeight(1,42);
 dash.getRange('A2:H2').merge().setValue('2026年12月｜非公開・回答者ベース。下の条件を変更すると各集計タブも更新されます。').setFontColor(muted).setFontSize(10);
 controls.forEach(([id,c,label],i)=>{const n=i*2+1,opts=['すべて',...SURVEY.questions.find(x=>x.id===id).options];dash.getRange(3,n,1,2).merge().setValue(label).setFontWeight('bold').setFontColor(dark);dash.getRange(4,n,1,2).merge().setValue(opts.includes(oldFilters[i])?oldFilters[i]:'すべて').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(opts,true).setAllowInvalid(false).build()).setBackground('#dcece1').setFontColor(dark);});
 dash.setRowHeight(4,36);
 const pref=range(col('pref')),prefectures='IFERROR(COUNTUNIQUE(FILTER('+pref+','+[range(2)+'<>""',pref+'<>""',pref+'<>"回答しない"',pref+'<>"その他・海外"',...filterTests].join(',')+')),0)';
 const kpis=[['対象回答数','='+total,'0'],['回答都道府県数','=IF('+total+'=0,0,'+prefectures+')','0'],['週4日以上の利用','=IF('+total+'=0,"—",('+hits('frequency',['6〜7日','4〜5日'])+')/'+total+')','0.0%'],['学習量が増えた','=IF('+total+'=0,"—",('+hits('change',['かなり増えた','少し増えた'])+')/'+total+')','0.0%'],['自校回答数（学校条件以外）','='+own,'0'],['他校回答数（学校条件以外）','='+other,'0'],['推奨度 NPS','=IF(('+validNps+')=0,"—",ROUND(100*(('+hits('recommend',['9','10'])+')-('+hits('recommend',['0','1','2','3','4','5','6'])+'))/('+validNps+'),1))','+0.0;-0.0;0.0'],['NPS 有効回答数','='+validNps,'0']];
 kpis.forEach(([label,formula,fmt],i)=>{const r=i<4?6:9,c=(i%4)*2+1;dash.getRange(r,c,1,2).merge().setValue(label).setBackground(pale).setFontColor(dark).setFontSize(10).setFontWeight('bold').setWrap(true);dash.getRange(r+1,c,1,2).merge().setFormula(formula).setBackground(pale).setFontColor(dark).setFontWeight('bold').setFontSize(23).setNumberFormat(fmt);});
 dash.setRowHeight(7,42);dash.setRowHeight(10,42);
 dash.getRange('A11:H11').merge().setValue('NPS＝9–10点の割合 − 0–6点の割合。「わからない」は除外。少数回答の解釈には注意。').setFontColor(muted).setFontSize(10);
 const types={2:['pref','grade','school','level','source','frequency','duration','materials'],3:['change','impact','without'],4:['features','game','strength','friction'],5:['future','premium','payment','recommend','loss']},index={};
 for(const [idx,ids] of Object.entries(types)){
  const tab=tabs[Number(idx)];reset(tab);tab.setTabColor(green);title(tab,'A1:H1',NAMES[Number(idx)].slice(3));
  tab.getRange('A2:H2').merge().setValue('ダッシュボードの条件に連動｜複数回答の合計は100%を超えることがあります。自校・他校は学校以外の条件で比較。').setFontSize(10).setFontColor(muted).setWrap(true);
  const rows=[['質問・項目','選択肢','対象人数','対象割合','自校人数','自校割合','他校人数','他校割合']],blocks=[];
  for(const q of SURVEY.questions.filter(x=>ids.includes(x.id))){
   const cols=cs.map((c,i)=>({...c,n:i+1})).filter(c=>c.id===q.id),first=rows.length+3;
   for(const c of cols)for(const o of q.type==='multi'?[c.option]:q.options){
    const cond=[[range(c.n),q.type==='multi'?'1':esc(o)]],n=rows.length+3;
    const yes=count([...cond,[range(col('school')),'"はい"']],true),no=count([...cond,[range(col('school')),'"いいえ"']],true);
    rows.push([q.type==='matrix'?c.name:q.title,o,'='+count(cond),'=IF('+total+'=0,"",C'+n+'/'+total+')','='+yes,'=IF('+own+'=0,"",E'+n+'/'+own+')','='+no,'=IF('+other+'=0,"",G'+n+'/'+other+')']);
   }
   index[q.id]={tab:NAMES[Number(idx)],first,last:rows.length+2};blocks.push([first,rows.length+2]);
  }
  if(tab.getMaxRows()<rows.length+2)tab.insertRowsAfter(tab.getMaxRows(),rows.length+2-tab.getMaxRows());
  tab.getRange(3,1,rows.length,8).setValues(rows);header(tab,'A3:H3');tab.setRowHeight(3,35);tab.setFrozenRows(3);tab.setColumnWidth(1,320);tab.setColumnWidth(2,260);tab.setColumnWidths(3,6,100);tab.getRange(4,1,rows.length-1,8).setWrap(true).setVerticalAlignment('middle');tab.setRowHeights(4,rows.length-1,43);
  for(const [i,[first,last]] of blocks.entries())tab.getRange(first,1,last-first+1,8).setBackground(i%2?pale:'#ffffff');
  for(const c of [4,6,8])tab.getRange(4,c,rows.length-1,1).setNumberFormat('0.0%');
  tab.getRange(3,1,rows.length,8).createFilter();
  tab.setConditionalFormatRules([4,6,8].map(c=>SpreadsheetApp.newConditionalFormatRule().setGradientMinpointWithValue('#ffffff',SpreadsheetApp.InterpolationType.NUMBER,'0').setGradientMaxpointWithValue('#92c3a7',SpreadsheetApp.InterpolationType.NUMBER,'1').setRanges([tab.getRange(4,c,rows.length-1,1)]).build()));
 }
 function rank(id,r,c,label,limit,excluded=[]){
  const x=index[id],tab="'"+x.tab+"'!",labels=tab+'B'+x.first+':B'+x.last,nums=tab+'C'+x.first+':C'+x.last,pcts=tab+'D'+x.first+':D'+x.last;
  const constraints=[nums+'>0',...excluded.map(v=>labels+'<>'+esc(v))];
  title(dash,dash.getRange(r,c,1,4).getA1Notation(),label);
  dash.getRange(r+1,c,1,3).setValues([['選択肢','人数','割合']]);header(dash,dash.getRange(r+1,c,1,3).getA1Notation());
  dash.getRange(r+2,c).setFormula('=IFERROR(ARRAY_CONSTRAIN(SORT(FILTER({'+labels+','+nums+','+pcts+'},'+constraints.join(',')+'),2,FALSE),'+limit+',3),"")');
  dash.getRange(r+2,c,limit,1).setWrap(true).setFontSize(10);dash.getRange(r+2,c+2,limit,1).setNumberFormat('0.0%');dash.getRange(r+2,c,limit,3).setBackground(pale).setVerticalAlignment('middle');
  return dash.getRange(r+1,c,limit+1,2);
 }
 const charts=[
 [rank('features',13,1,'よく使われる機能 TOP 6',6,['特になし']),32,1,'利用される機能'],
 [rank('friction',13,5,'改善要望・利用しない理由 TOP 6',6,['特にない']),32,5,'改善要望'],
 [rank('premium',22,1,'有料追加機能の需要 TOP 6',6,['特に魅力を感じるものはない','その他']),49,1,'追加機能の需要'],
 [rank('future',22,5,'新しい学習内容の需要 TOP 6',6,['特にない','その他']),49,5,'新教材の需要']
 ];
 dash.setRowHeights(15,6,42);dash.setRowHeights(24,6,42);
 dash.getRange('A30:H30').merge().setValue('上位6件・割合は対象回答者数を分母とする。除外した選択肢を含む全回答は詳細タブで確認。').setFontSize(10).setFontColor(muted);
 charts.forEach(([r,row,c,name])=>dash.insertChart(dash.newChart().asBarChart().addRange(r).setNumHeaders(1).setPosition(row,c,0,0).setOption('title',name).setOption('legend',{position:'none'}).setOption('colors',[green]).setOption('width',480).setOption('height',380).setOption('chartArea',{left:180,top:40,width:'55%',height:'75%'}).setOption('hAxis',{minValue:0,format:'0'}).setOption('vAxis',{direction:-1}).build()));
 rank('payment',66,1,'追加機能の利用・購入意向',5);rank('source',66,5,'ゴイモンを知ったきっかけ',8);dash.setRowHeights(68,8,42);dash.setFrozenRows(4);
 const comments=tabs[6];reset(comments);title(comments,'A1:D1','自由記述｜外部公開は個人情報に注意');comments.getRange('A2:D2').setValues([['在籍校','学年','目標級','自由記述']]);header(comments,'A2:D2');
 comments.getRange('A3').setFormula('=IFERROR(FILTER({'+[col('school'),col('grade'),col('level'),col('comment')].map(range).join(',')+'},'+range(col('comment'))+'<>"",'+filterTests.join(',')+'),"")');comments.setColumnWidths(1,3,130);comments.setColumnWidth(4,550);comments.getRange('D3:D').setWrap(true);comments.setFrozenRows(2);
 ss.setActiveSheet(dash);ss.moveActiveSheet(1);SpreadsheetApp.flush();console.log(ss.getUrl());return ss.getUrl();
}

// Test data is generated locally and never written to the production sheet.
function serializeSurveyRow(id,a,at){
 const safe=s=>typeof s==='string'&&/^[\s]*[=+\-@]/.test(s)?"'"+s:s;
 return columns().map(c=>c.id==='timestamp'?at:c.id==='id'?id:c.option!==undefined?Number(a[c.id].includes(c.option)):c.row!==undefined?a[c.id][c.row]:safe(a[c.id]));
}
function demoAnswers(i){
 const a={};
 for(const [n,q] of SURVEY.questions.entries()){
  const v=i*17+n*13;
  if(q.type==='text'){a[q.id]=i%4===0?['【架空】苦手な問題の解説がほしい','【架空】通学中に単語を覚えられる','【架空】ダンジョンで何度も挑戦した'][Math.floor(i/4)%3]:'';}
  else if(q.type==='matrix')a[q.id]=q.rows.map((_,r)=>q.options[(v+r*7+Math.floor(i/5))%q.options.length]);
  else if(q.type==='multi'){const opts=q.options.filter(o=>o!==q.exclusive);a[q.id]=q.exclusive&&i%13===0?[q.exclusive]:Array.from({length:Math.min(q.max||3,opts.length,1+i%3)},(_,j)=>opts[(v+j)%opts.length]);}
  else a[q.id]=q.options[(v+Math.floor(i/4))%q.options.length];
 }
 a.school=i<24?'はい':i<58?'いいえ':'回答しない';
 a.pref=i<24?'奈良県':['大阪府','兵庫県','愛知県','東京都','福岡県','奈良県','静岡県','北海道'][i%8];
 a.grade=['高校1年生','高校2年生','高校3年生'][i%3];
 a.level=i%3===0?'全商英検1級':'全商英検2級';
 return validateAnswers(a);
}
function setupSurveyDemo(){
 const ss=SpreadsheetApp.create('【架空データ・確認専用】GOIMON アンケート分析');
 const url=buildSurveySpreadsheet(ss),raw=ss.getSheetByName(NAMES[1]);
 const rows=Array.from({length:60},(_,i)=>serializeSurveyRow('demo-'+String(i+1).padStart(3,'0'),demoAnswers(i),new Date(Date.UTC(2026,11,9,0,i))));
 raw.getRange(2,1,rows.length,columns().length).setValues(rows);
 ss.getSheetByName(NAMES[0]).getRange('A1').setValue('【架空データ】GOIMON アンケート分析');
 SpreadsheetApp.flush();console.log('確認専用（本番とは別）: '+url);return url;
}

function result(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);}
function doPost(e){let lock;try{if(!e||!e.postData||e.postData.contents.length>24000)return result({ok:false,error:'invalid'});const p=JSON.parse(e.postData.contents);if(p.survey!==SURVEY.id||p.consent!==true||typeof p.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.id))return result({ok:false,error:'invalid'});const a=validateAnswers(p.answers);lock=LockService.getScriptLock();lock.waitLock(15000);const raw=sheet().getSheetByName(NAMES[1]);const last=raw.getLastRow();if(last>1&&raw.getRange(2,2,last-1,1).createTextFinder(p.id).matchEntireCell(true).findNext())return result({ok:true,survey:SURVEY.id,id:p.id});if(Date.now()<Date.parse(SURVEY.start)||Date.now()>=Date.parse(SURVEY.end))return result({ok:false,error:'closed'});const values=serializeSurveyRow(p.id,a,new Date());raw.appendRow(values);SpreadsheetApp.flush();return result({ok:true,survey:SURVEY.id,id:p.id});}catch(err){return result({ok:false,error:'invalid_or_unavailable'});}finally{if(lock&&lock.hasLock())lock.releaseLock();}}
