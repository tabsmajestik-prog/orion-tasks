/* Логика ответов: данные, расчёты, основания, разбор уточнений.
   Перенесена из прототипа без изменений; функции графиков возвращают
   описание данных для Recharts вместо SVG-строки. */
/* eslint-disable */
/* ================== ДАННЫЕ ================== */
var CO=[
 {id:'prom', name:'Вектор-Пром', ind:'Производство',      r2:820,r3:860,cash3:845,ar2:140,ar3:155,t2:70,t3:112,paid3:112,pen3:0},
 {id:'torg', name:'Вектор-Торг', ind:'Оптовая торговля',  r2:610,r3:825,cash3:590,ar2:95, ar3:330,t2:60,t3:74, paid3:41, pen3:1.9},
 {id:'log',  name:'Вектор-Логистик', ind:'Логистика',     r2:230,r3:245,cash3:238,ar2:40, ar3:47, t2:25,t3:27, paid3:27, pen3:0, stale:12},
 {id:'serv', name:'Вектор-Сервис', ind:'Сервис',          r2:85, r3:88, cash3:86, ar2:12, ar3:14, t2:8, t3:9,  paid3:9,  pen3:0},
 {id:'stroy',name:'Вектор-Строй', ind:'Строительство',    r2:390,r3:405,cash3:330,ar2:120,ar3:195,t2:42,t3:46, paid3:30, pen3:0.8},
 {id:'agro', name:'Вектор-Агро', ind:'Сельское хозяйство',r2:160,r3:115,cash3:110,ar2:30, ar3:35, t2:21,t3:14, paid3:14, pen3:0, partial:true}
];
var COLS={r2:'Выручка, II кв.',r3:'Выручка, III кв.',cash3:'Поступления, III кв.',ar2:'ДЗ на 30.06',ar3:'ДЗ на 30.09',t2:'Налоги, II кв.',t3:'Налоги, III кв.',paid3:'Уплачено в срок, III кв.',pen3:'Пени, III кв.'};
var PARTIAL_COLS=['r3','cash3','ar3','t3','paid3','pen3'];
var ONEOFF=38;
var FACTS={
 torg:'Вектор-Торг: 65 % дебиторской задолженности на 30.09.2026 приходится на одного покупателя — ООО «Меридиан». С июля 2026 года ему отгружают с отсрочкой платежа 90 дней вместо 30.',
 stroy:'Вектор-Строй: основной заказчик — ООО «Меридиан».',
 prom:'Вектор-Пром: в августе 2026 года компания единовременно погасила отсрочку по налогам, предоставленную в 2025 году (38 млн ₽). Платёж включён в «Налоги, III кв.» и был запланирован заранее.',
 log:'Вектор-Логистик: данные последний раз обновлялись 12 дней назад (24.11.2026).',
 agro:'Вектор-Агро: данные за сентябрь не поступили, показатели III квартала — за июль–август 2026 года.'
};
var QS=[
 {id:'q1',chip:'Почему не хватило денег на налоги?',text:'Почему в III квартале нам не хватило средств на уплату налогов в срок, хотя выручка выросла?',short:'Почему не хватило средств на налоги в III кв.'},
 {id:'q2',chip:'Кто больше всех нарастил налоговую нагрузку?',text:'Какая компания группы больше всех нарастила налоговую нагрузку в III квартале?',short:'Рост налоговой нагрузки, III кв.'},
 {id:'q3',chip:'Сравни выручку за II и III кварталы',text:'Сравни выручку группы за II и III кварталы.',short:'Выручка группы: II и III кв.'},
 {id:'q4',chip:'Сколько пеней заплатили и почему?',text:'Сколько пеней заплатила группа в III квартале и из-за чего?',short:'Пени группы за III кв. и причины'},
 {id:'q5',chip:'Есть ли контрагенты, общие для нескольких компаний?',text:'Есть ли у нас контрагенты, от которых зависят сразу несколько компаний группы?',short:'Общие контрагенты компаний группы'}
];
var TYPICAL=[
 {n:'Управленческая отчётность группы — сентябрь 2026',d:'Ежемесячно · 6 компаний · обновлён 05.10.2026'},
 {n:'Отчёт о движении денежных средств — III кв. 2026',d:'Ежеквартально · обновлён 10.10.2026'},
 {n:'Налоговый календарь и платежи',d:'Ежемесячно · обновлён 05.10.2026'},
 {n:'Дебиторская задолженность по срокам',d:'Ежемесячно · обновлён 05.10.2026'}
];

/* ================== УТИЛИТЫ ================== */
function byId(id){for(var i=0;i<CO.length;i++)if(CO[i].id===id)return CO[i];return null}
function sum(a,k){return a.reduce(function(s,c){return s+c[k]},0)}
function fmt(n,d){d=d||0;var neg=n<0;var s=Math.abs(n).toFixed(d);var p=s.split('.');var i=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,' ');return (neg&&Number(s)!==0?'−':'')+i+(p[1]?','+p[1]:'')}
function sg(n,d){return (n>0?'+':'')+fmt(n,d)}
function pc(n,d){return fmt(n,d==null?1:d)+' %'}
var M=' млн ₽';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function strip(h){return h.replace(/<[^>]+>/g,'')}
function names(arr){var n=arr.map(function(c){return c.name});if(n.length<2)return n.join('');return n.slice(0,-1).join(', ')+' и '+n[n.length-1]}
function niceMax(v){if(v<=0)return 1;var p=Math.pow(10,Math.floor(Math.log10(v)));var n=v/p;var m=n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10;return m*p}
function scopeOf(o){var s=CO.slice();if(o.only)s=s.filter(function(c){return o.only.indexOf(c.id)>=0});if(o.exclude)s=s.filter(function(c){return o.exclude.indexOf(c.id)<0});return s}
function rows(set){return set.map(function(c){return c.id})}

/* ================== ОПИСАНИЯ ГРАФИКОВ (рисует Recharts) ================== */
function hbars(cfg){cfg.kind='hbars';return cfg}
function vbars(cfg){cfg.kind='vbars';return cfg}
function stacked(cfg){cfg.kind='stacked';return cfg}
function depGraph(){return {kind:'dep',svg:depGraphSvg()}}
var HATCH='<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><rect width="6" height="6" fill="#dfe6fb"/><line x1="0" y1="0" x2="0" y2="6" stroke="#2f5bea" stroke-width="2.4"/></pattern></defs>';
function depGraphSvg(){
 var w=860,h=300,g='';
 var mx=130,my=150,BX=430;
 var comp=[
  {id:'torg',y:40,on:true,lab:'ДЗ ≈214,5 млн ₽ (65 %) · отсрочка 90 дн.'},
  {id:'stroy',y:100,on:true,lab:'основной заказчик · доля в ДЗ неизвестна'},
  {id:'prom',y:160},{id:'log',y:205},{id:'serv',y:250},{id:'agro',y:295}
 ];
 comp.forEach(function(c,i){
  var cy=c.y-10,co=byId(c.id);
  if(c.on){
   g+='<path d="M'+(mx+80)+','+my+' C 300,'+my+' 320,'+cy+' '+BX+','+cy+'" fill="none" stroke="#e8590c" stroke-width="'+(c.id==='torg'?4:3)+'"/>';
   g+='<text x="'+(BX+174)+'" y="'+(cy+4)+'" class="vl" style="fill:#c2410c">'+esc(c.lab)+'</text>';
  }else{
   g+='<path d="M'+(mx+80)+','+my+' C 300,'+my+' 320,'+cy+' '+BX+','+cy+'" fill="none" stroke="#d5d9e0" stroke-width="1.2" stroke-dasharray="4 4"/>';
  }
  g+='<rect x="'+BX+'" y="'+(cy-15)+'" width="160" height="30" rx="8" fill="'+(c.on?'#fff1eb':'#fff')+'" stroke="'+(c.on?'#f6cdb9':'#e4e7ec')+'"/>';
  g+='<text x="'+(BX+14)+'" y="'+(cy+5)+'" class="cat" style="font-weight:'+(c.on?700:400)+'">'+co.name+'</text>';
  if(!c.on)g+='<text x="'+(BX+174)+'" y="'+(cy+4)+'" class="ax">нет данных о покупателях</text>';
 });
 g+='<rect x="'+(mx-80)+'" y="'+(my-30)+'" width="160" height="60" rx="10" fill="#c2410c"/><text x="'+mx+'" y="'+(my-4)+'" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:14px">ООО «Меридиан»</text><text x="'+mx+'" y="'+(my+15)+'" text-anchor="middle" style="fill:#ffe0d2;font-size:11.5px">покупатель / заказчик</text>';
 return '<svg viewBox="0 0 '+w+' '+(h+20)+'" width="'+w+'" height="'+(h+20)+'">'+g+'</svg>';
}

/* ================== ОСНОВАНИЯ ================== */
function EV(title,o){o.title=title;return o}
function staleNote(ids){var n=[];if(ids.indexOf('log')>=0)n.push(FACTS.log);if(ids.indexOf('agro')>=0)n.push(FACTS.agro);return n}

/* ================== ОТВЕТЫ ================== */
function dqWarn(ids,extra){
 var w=[];
 if(ids.indexOf('agro')>=0)w.push('<b>Вектор-Агро:</b> по III кварталу есть только июль и август, сентябрь ещё не пришёл.'+(extra&&extra.agro?' '+extra.agro:''));
 if(ids.indexOf('log')>=0)w.push('<b>Вектор-Логистик:</b> данные не обновлялись 12 дней (с 24.11.2026), цифры могут измениться.');
 if(extra&&extra.prom)w.push(extra.prom);
 return w;
}

/* --- Вопрос 1 --- */
function bQ1(o){
 var all=CO,R2=sum(all,'r2'),R3=sum(all,'r3'),C3=sum(all,'cash3'),A2=sum(all,'ar2'),A3=sum(all,'ar3'),T3=sum(all,'t3'),P3=sum(all,'paid3'),PEN=sum(all,'pen3');
 var gap=R3-C3,dA=A3-A2,late=T3-P3,t=byId('torg'),s=byId('stroy'),p=byId('prom');
 var dT=t.ar3-t.ar2,dS=s.ar3-s.ar2,share=Math.round((dT+dS)/dA*100);
 var cmp=CO.filter(function(c){return !c.partial}),cR2=sum(cmp,'r2'),cR3=sum(cmp,'r3');
 var ids=rows(all);
 var evGap=EV('Разрыв между выручкой и поступлениями равен приросту дебиторской задолженности',{rows:ids,cols:['r3','cash3','ar2','ar3'],hl:ids.map(function(i){return i+'.r3'}).concat(ids.map(function(i){return i+'.cash3'}),ids.map(function(i){return i+'.ar2'}),ids.map(function(i){return i+'.ar3'})),formula:['Σ Выручка III кв. − Σ Поступления III кв. = '+fmt(R3)+' − '+fmt(C3)+' = '+fmt(gap),'Σ ДЗ 30.09 − Σ ДЗ 30.06 = '+fmt(A3)+' − '+fmt(A2)+' = '+fmt(dA),'Сверка по каждой компании: Выручка − Поступления = ΔДЗ ✓'],notes:staleNote(ids)});
 var evT=EV('Вектор-Торг: рост ДЗ и зависимость от ООО «Меридиан»',{rows:['torg'],cols:['r2','r3','cash3','ar2','ar3'],hl:['torg.r3','torg.cash3','torg.ar2','torg.ar3'],formula:['ΔДЗ = 330 − 95 = +'+dT+' (×'+fmt(t.ar3/t.ar2,1)+')','Доля «Меридиана» в ДЗ: 65 % × 330 = 214,5','Не поступило деньгами: 825 − 590 = '+(t.r3-t.cash3)],facts:[FACTS.torg]});
 var evS=EV('Вектор-Строй: рост ДЗ, основной заказчик — ООО «Меридиан»',{rows:['stroy'],cols:['r3','cash3','ar2','ar3'],hl:['stroy.r3','stroy.cash3','stroy.ar2','stroy.ar3'],formula:['ΔДЗ = 195 − 120 = +'+dS,'Не поступило деньгами: 405 − 330 = '+(s.r3-s.cash3)],facts:[FACTS.stroy],notes:['Доля «Меридиана» в ДЗ Вектор-Строй в данных не указана.']});
 var evLate=EV('Налоги не уплачены в срок только у Вектор-Торг и Вектор-Строй',{rows:ids,cols:['t3','paid3','pen3'],hl:['torg.t3','torg.paid3','stroy.t3','stroy.paid3','torg.pen3','stroy.pen3'],formula:['Вектор-Торг: 74 − 41 = 33','Вектор-Строй: 46 − 30 = 16','Итого не уплачено в срок: '+fmt(late)+' из '+fmt(T3)+' ('+pc(late/T3*100,0)+')','У остальных компаний «Уплачено в срок» = «Налоги»'],notes:staleNote(['agro'])});
 var evP=EV('Рост налогов Вектор-Пром — плановый разовый платёж, уплачен в срок',{rows:['prom'],cols:['t2','t3','paid3'],hl:['prom.t2','prom.t3','prom.paid3'],formula:['Налоги: 112 − 70 = +42, из них 38 — погашение отсрочки 2025 г.','Без разового платежа: 112 − 38 = 74 (+4 к II кв.)','Уплачено в срок: 112 из 112'],facts:[FACTS.prom]});
 var evRev=EV('Выручка выросла: сопоставимо, без Вектор-Агро',{rows:ids,cols:['r2','r3'],hl:rows(cmp).map(function(i){return i+'.r2'}).concat(rows(cmp).map(function(i){return i+'.r3'})),formula:['5 компаний (без Агро): '+fmt(cR3)+' − '+fmt(cR2)+' = +'+fmt(cR3-cR2)+' ('+pc((cR3-cR2)/cR2*100)+')','С Агро (некорректно — 2 мес.): '+fmt(R3)+' − '+fmt(R2)+' = +'+fmt(R3-R2)],notes:staleNote(ids)});
 return {
  title:QS[0].text,scope:'6 компаний · II–III кв. 2026',
  warns:dqWarn(ids,{agro:'На вывод это не влияет: Агро заплатила налоги вовремя.'}),
  summary:'Выручка выросла, но <b>'+fmt(gap)+M+' так и не пришли на счета</b> — покупатели остались должны. '+share+' % этого долга появилось у <b>Вектор-Торг (+'+dT+')</b> и <b>Вектор-Строй (+'+dS+')</b>. У обеих компаний главный покупатель — <b>ООО «Меридиан»</b>: с июля ему дают 90 дней на оплату вместо 30. Именно эти компании заплатили с опозданием <b>'+fmt(late)+M+'</b> налогов. Вектор-Пром здесь ни при чём: его налоги выросли из-за планового разового платежа, и он заплатил их вовремя.',
  chain:[
   {k:'Причина',v:'Отсрочка 90 дней',t:'«Меридиану»',s:'для ООО «Меридиан» с июля, раньше было 30',ev:evT},
   {k:'Деньги не пришли',v:fmt(gap)+M,t:'не пришли',s:'долг покупателей: Торг +'+dT+', Строй +'+dS,ev:evGap,tone:'bad'},
   {k:'Не хватило на налоги',v:fmt(late)+M,t:'налогов с опозданием',s:'заплачено с опозданием: Торг 33, Строй 16',ev:evLate,tone:'bad'},
   {k:'Последствие',v:fmt(PEN,1)+M,t:'пеней',s:'не меньше: по Агро нет сентября',ev:evLate,tone:'bad'}
  ],
  kpis:[
   {l:'Выручка III кв., сопоставимо',v:fmt(cR3),u:'млн ₽',s:sg(cR3-cR2)+' ('+sg((cR3-cR2)/cR2*100,1)+' %) к II кв., без Агро',ev:evRev},
   {l:'Не пришло деньгами',v:fmt(gap),u:'млн ₽',s:'= рост долга покупателей: '+fmt(A2)+' → '+fmt(A3),ev:evGap,tone:'bad'},
   {l:'Налоги с опозданием',v:fmt(late),u:'млн ₽',s:pc(late/T3*100,0)+' из '+fmt(T3)+' · Торг 33, Строй 16',ev:evLate,tone:'bad'},
   {l:'Пени',v:fmt(PEN,1),u:'млн ₽',s:'не меньше: по Агро нет сентября',ev:evLate}
  ],
  chart:{t:'Где выручка не превратилась в деньги и где налоги заплачены с опозданием, млн ₽',
   legend:[{n:'Не пришло деньгами (рост долга покупателей)',c:'var(--s2)'},{n:'Налоги с опозданием',c:'var(--s3)'}],
   svg:hbars({series:[{name:'Рост ДЗ',color:'#2f5bea'},{name:'Не уплачено в срок',color:'#e8590c'}],
    items:CO.slice().sort(function(a,b){return (b.r3-b.cash3)-(a.r3-a.cash3)}).map(function(c){return {label:c.name,sub:c.partial?'III кв. — 2 мес.':(c.stale?'данные 12 дн. назад':''),subWarn:true,vals:[c.r3-c.cash3,c.t3-c.paid3]}}),pad:60}),
   note:'Налоги опоздали ровно там, где покупатели перестали платить вовремя.'},
  findings:[
   {t:'Выручка за квартал больше поступлений на <b>'+fmt(gap)+M+'</b> — ровно на столько же вырос долг покупателей (с '+fmt(A2)+' до '+fmt(A3)+').',ev:evGap,k:'Посчитано по данным учёта'},
   {t:'<b>Вектор-Торг:</b> долг покупателей вырос в '+fmt(t.ar3/t.ar2,1)+' раза — с 95 до 330'+M+'. 65 % этого долга — ООО «Меридиан», около 214,5'+M+'; с июля он платит через 90 дней вместо 30.',ev:evT,k:'Учёт + сведения от компании',tone:'bad'},
   {t:'<b>Вектор-Строй:</b> долг покупателей вырос на '+dS+M+' (со 120 до 195), главный заказчик — тоже ООО «Меридиан».',ev:evS,k:'Учёт + сведения от компании',tone:'bad'},
   {t:'С опозданием налоги заплатили только <b>Вектор-Торг (33 из 74)</b> и <b>Вектор-Строй (16 из 46)</b> — те же компании. Пени — '+fmt(PEN,1)+M+'.',ev:evLate,k:'Посчитано по данным учёта',tone:'bad'},
   {t:'Налоги Вектор-Пром выросли на 42'+M+', но 38 из них — заранее запланированное погашение отсрочки за 2025 год, и заплатили их вовремя. <b>К нехватке денег это не относится.</b>',ev:evP,k:'Учёт + сведения от компании',tone:'warn'}
  ],
  options:optionsMeridian(),
  method:'<b>Как считали.</b> «Не пришло деньгами» — это выручка минус оплаты от покупателей. Остатков на счетах и займов между компаниями группы в данных нет, поэтому мы не оцениваем, могла ли группа перекинуть деньги из одной компании в другую.',
  chips:['Подробнее про «Меридиан»','Сравни с прошлым годом','Покажи по месяцам']
 };
}

function optionsMeridian(){
 var t=byId('torg');
 return [
  {id:'o1',t:'Пересмотреть условия отсрочки для ООО «Меридиан»',
   why:'После перехода на отсрочку 90 дней долг покупателей Торга вырос с 95 до 330'+M+'; 65 % этого долга — «Меридиан».',
   eff:'Деньги Торгу будут приходить быстрее. Насколько — посчитать нельзя: нет графика платежей «Меридиана».',
   risk:'Можно потерять объём: выручка Торга выросла на 215'+M+' за квартал, а связан ли рост с «Меридианом», по данным не видно.',
   ev:EV('Основание варианта: условия отсрочки «Меридиана»',{rows:['torg'],cols:['r2','r3','cash3','ar2','ar3'],hl:['torg.ar2','torg.ar3','torg.r2','torg.r3'],formula:['ДЗ: 95 → 330 (+235)','Выручка: 610 → 825 (+215)'],facts:[FACTS.torg],notes:['Нет данных: маржа по «Меридиану», условия договора, график платежей.']})},
  {id:'o2',t:'Запросить обеспечение по долгу «Меридиана»',
   why:'Один покупатель — это около 214,5'+M+' долга перед Торгом и главный заказчик Строя (у Строя покупатели должны 195'+M+').',
   eff:'Меньше риск, что долг не вернут, но быстрее деньги не придут.',
   risk:'Нужно согласие покупателя; условия договора ассистенту неизвестны.',
   ev:EV('Основание варианта: концентрация на одном покупателе',{rows:['torg','stroy'],cols:['ar3'],hl:['torg.ar3','stroy.ar3'],formula:['Торг: 65 % × 330 = 214,5','Строй: доля «Меридиана» в 195 не указана'],facts:[FACTS.torg,FACTS.stroy]})},
  {id:'o3',t:'Резервировать средства под налоги Торга и Строя',
   why:'В III квартале 49'+M+' налогов заплачено с опозданием, пени — 2,7'+M+'.',
   eff:'Пеней не будет, даже если условия отсрочки останутся прежними.',
   risk:'Деньги будут лежать в резерве, а не работать.',
   ev:EV('Основание варианта: просрочка налогов',{rows:['torg','stroy'],cols:['t3','paid3','pen3'],hl:['torg.t3','torg.paid3','torg.pen3','stroy.t3','stroy.paid3','stroy.pen3'],formula:['Торг: 74 − 41 = 33, пени 1,9','Строй: 46 − 30 = 16, пени 0,8']})}
 ];
}

/* --- Вопрос 2 --- */
function bQ2(o){
 var set=scopeOf(o),ids=rows(set),hasP=ids.indexOf('prom')>=0;
 var data=set.map(function(c){
  var t3n=c.t3-((c.id==='prom'&&!o.oneoff)?ONEOFF:0);
  var s2=c.t2/c.r2*100,s3=t3n/c.r3*100,s3raw=c.t3/c.r3*100;
  return {c:c,t3n:t3n,s2:s2,s3:s3,dpp:s3-s2,dppRaw:s3raw-s2,dabs:c.partial?null:t3n-c.t2,dabsRaw:c.partial?null:c.t3-c.t2};
 });
 if(!data.length)return null;
 var bs=data.slice().sort(function(a,b){return b.dpp-a.dpp})[0];
 var abs=data.filter(function(d){return d.dabs!=null});
 var ba=abs.length?abs.slice().sort(function(a,b){return b.dabs-a.dabs})[0]:null;
 var share=o.metric!=='abs';
 var sum1='';
 if(hasP&&!o.oneoff&&set.length>1)sum1='На первый взгляд — <b>Вектор-Пром</b>: налоги выросли на 42'+M+'. Но <b>38'+M+' из них — плановое погашение отсрочки за 2025 год</b>, а не рост нагрузки. ';
 if(hasP&&o.oneoff)sum1='Если учитывать разовый платёж Вектор-Пром (38'+M+', погашение отсрочки за 2025 год), ';
 var weak=bs.dpp<1&&!(hasP&&o.oneoff&&bs.c.id==='prom');
 var sum2=(sum1&&!o.oneoff?'Без него '+(weak?'заметного роста нет ни у кого: ':''):'')+
  'сильнее всего доля налогов в выручке изменилась у <b>'+bs.c.name+'</b>: '+sg(bs.dpp,1)+' п.п. (с '+fmt(bs.s2,1)+' до '+fmt(bs.s3,1)+' %)'+(bs.c.partial?' *':'')+'.';
 if(!sum1)sum2=sum2.charAt(0).toUpperCase()+sum2.slice(1);
 var sum3='';
 if(ba&&ba!==bs)sum3=' В рублях больше всех прибавил <b>'+ba.c.name+'</b> ('+sg(ba.dabs)+M+')'+(ba.dpp<0?', но его нагрузка даже снизилась — выручка росла быстрее налогов.':'.');
 if(set.length===1){var d=data[0];sum1='';sum2='У <b>'+d.c.name+'</b> доля налогов в выручке изменилась с '+fmt(d.s2,1)+' до '+fmt(d.s3,1)+' % ('+sg(d.dpp,1)+' п.п.), налоги — с '+fmt(d.c.t2)+' до '+fmt(d.t3n)+M+(d.c.id==='prom'&&!o.oneoff?' без разового платежа 38'+M+' (с ним — 112)':'')+'.';sum3=''}
 var mk=function(d){return EV('Налоговая нагрузка '+d.c.name,{rows:[d.c.id],cols:['r2','r3','t2','t3'],hl:[d.c.id+'.r2',d.c.id+'.r3',d.c.id+'.t2',d.c.id+'.t3'],formula:['Нагрузка = налоги за квартал ÷ выручка за квартал','II кв.: '+d.c.t2+' ÷ '+d.c.r2+' = '+fmt(d.s2,2)+' %','III кв.: '+d.t3n+(d.c.id==='prom'&&!o.oneoff?' (112 − 38)':'')+' ÷ '+d.c.r3+' = '+fmt(d.s3,2)+' %','Изменение: '+sg(d.dpp,2)+' п.п.; в рублях: '+(d.dabs==null?'не сравнимо (2 мес.)':sg(d.dabs))],facts:d.c.id==='prom'?[FACTS.prom]:[],notes:staleNote([d.c.id])})};
 var evAll=EV('Налоговая нагрузка всех выбранных компаний',{rows:ids,cols:['r2','r3','t2','t3'],hl:[].concat.apply([],ids.map(function(i){return [i+'.r2',i+'.r3',i+'.t2',i+'.t3']})),formula:data.map(function(d){return d.c.name+': '+fmt(d.s2,1)+' % → '+fmt(d.s3,1)+' % ('+sg(d.dpp,1)+' п.п.)'+(d.c.id==='prom'&&!o.oneoff?' — без разового платежа':'')}),facts:hasP?[FACTS.prom]:[],notes:staleNote(ids)});
 var sorted=data.slice().sort(function(a,b){return share?b.dpp-a.dpp:((b.dabs==null?-1e9:b.dabs)-(a.dabs==null?-1e9:a.dabs))});
 var fs=[];
 if(hasP)fs.push({t:o.oneoff?'В расчёт включён разовый платёж Вектор-Пром — 38'+M+' (погашение отсрочки за 2025 год). Реальную нагрузку он искажает.':'Вектор-Пром: налоги выросли с 70 до 112, но 38'+M+' — плановое погашение отсрочки за 2025 год. <b>Мы его не учитываем</b>: без него налоги выросли с 70 до 74.',ev:mk(data.filter(function(d){return d.c.id==='prom'})[0]),k:'Учёт + сведения от компании',tone:'warn'});
 if(set.length>1){
  fs.push({t:'Сильнее всего изменилась доля налогов в выручке у <b>'+bs.c.name+'</b>: '+sg(bs.dpp,1)+' п.п.'+(weak?' У всех компаний изменения меньше 1 п.п.':''),ev:mk(bs),k:'Посчитано по данным учёта'});
  if(ba&&ba!==bs)fs.push({t:'В рублях больше всех прибавил <b>'+ba.c.name+'</b>: '+sg(ba.dabs)+M+(ba.dpp<0?', а доля налогов в выручке у него снизилась на '+fmt(-ba.dpp,1)+' п.п.':''),ev:mk(ba),k:'Посчитано по данным учёта'});
 }
 if(ids.indexOf('agro')>=0)fs.push({t:'Вектор-Агро: по III кварталу есть только июль и август. Долю налогов в выручке сравнить можно (с '+fmt(data.filter(function(d){return d.c.partial})[0].s2,1)+' до '+fmt(data.filter(function(d){return d.c.partial})[0].s3,1)+' %), а суммы в рублях — нет.',ev:mk(data.filter(function(d){return d.c.partial})[0]),k:'Оговорка по данным',tone:'warn'});
 var full=data.filter(function(d){return !d.c.partial}),tot2=full.reduce(function(s,d){return s+d.c.t2},0),tot3=full.reduce(function(s,d){return s+d.t3n},0);
 var chips=[share?'Покажи в рублях':'Покажи в доле от выручки'].concat(hasP?[o.oneoff?'Без разового платежа Пром':'С учётом разового платежа Пром']:[]).concat(['Только торговые компании','Сравни с прошлым годом']);
 return {
  title:QS[1].text,scope:set.length+' '+(set.length===1?'компания':'компании')+' · II–III кв. 2026',
  warns:dqWarn(ids,{agro:'Рост в рублях по Агро не сравниваем, долю в выручке — сравниваем.',prom:hasP?('<b>Вектор-Пром:</b> разовый платёж 38 млн ₽ (погашение отсрочки за 2025 год) '+(o.oneoff?'включён в расчёт.':'в расчёт не включён.')):null}),
  summary:sum1+sum2+sum3,
  kpis:[
   {l:'Лидер по росту доли налогов',v:bs.c.name.replace('Вектор-',''),u:'',s:sg(bs.dpp,1)+' п.п.: '+fmt(bs.s2,1)+' % → '+fmt(bs.s3,1)+' %',ev:mk(bs)},
   ba?{l:'Лидер по росту в рублях',v:ba.c.name.replace('Вектор-',''),u:'',s:sg(ba.dabs)+M+(ba.dpp<0?' · нагрузка '+sg(ba.dpp,1)+' п.п.':''),ev:mk(ba)}:{l:'Лидер по росту в рублях',v:'—',u:'',s:'нет сопоставимых данных',ev:evAll},
   hasP?{l:'Вектор-Пром с разовым платежом',v:'+42',u:'млн ₽',s:'из них 38 — отсрочка 2025 г.',ev:mk(data.filter(function(d){return d.c.id==='prom'})[0]),tone:'warn'}:{l:'Налоги III кв., выбранные компании',v:fmt(tot3),u:'млн ₽',s:'II кв.: '+fmt(tot2)+(full.length<data.length?' · без Агро (2 мес.)':''),ev:evAll},
   {l:'Определение',v:share?'доля':'рубли',u:'',s:share?'налоги ÷ выручка за квартал':'налоги III кв. − II кв.',ev:evAll}
  ],
  chart:{t:share?'Изменение налоговой нагрузки, п.п. (III кв. к II кв.)':'Изменение налогов к уплате, млн ₽ (III кв. к II кв.)',
   legend:hasP&&!o.oneoff?[{n:share?'Без разовых платежей':'Без разовых платежей',c:'var(--s2)'},{n:'С разовым платежом Пром',c:'',dash:true}]:[{n:share?'Изменение доли, п.п.':'Изменение, млн ₽',c:'var(--s2)'}],
   svg:hbars({series:[{name:share?'Изменение, п.п.':'Изменение, млн ₽',color:'#2f5bea'}],fmt:share?function(v){return sg(v,1)+' п.п.'}:function(v){return sg(v)+' млн ₽'},pad:hasP&&!o.oneoff?260:110,
    items:sorted.map(function(d){var v=share?d.dpp:d.dabs;return {label:d.c.name,sub:d.c.partial?'III кв. — 2 мес.':(d.c.stale?'данные 12 дн. назад':''),subWarn:true,vals:[v],na:'не сравнимо: 2 мес. из 3',ghost:(d.c.id==='prom'&&!o.oneoff)?[share?d.dppRaw:d.dabsRaw]:null,colors:[v!=null&&v<0?'#aab6cf':null]}})}),
   note:share?'Нагрузка = налоги к уплате за квартал ÷ выручка за квартал. Отрицательное значение — нагрузка снизилась.':'В рублях рост налогов во многом повторяет рост выручки — для сравнения компаний разного размера используйте долю.'},
  findings:fs,
  method:'<b>Как считали.</b> Налоговая нагрузка — это доля налогов в выручке за квартал. Разбивки по видам налогов (НДС, налог на прибыль) в данных нет, поэтому объяснить рост по видам налогов мы не можем.',
  chips:chips
 };
}

/* --- Вопрос 3 --- */
function bQ3(o){
 var set=scopeOf(o),ids=rows(set),agro=set.filter(function(c){return c.partial})[0];
 var comp=set.filter(function(c){return o.includeAgro||!c.partial});
 if(!comp.length)comp=set;
 var R2=sum(comp,'r2'),R3=sum(comp,'r3'),d=R3-R2,p=d/R2*100;
 var top=comp.slice().sort(function(a,b){return (b.r3-b.r2)-(a.r3-a.r2)})[0];
 var group=set.length===CO.length;
 var who=comp.length===1?comp[0].name:(group?'группы':'выбранных компаний');
 var s='Выручка '+who+' '+(d>=0?'выросла':'снизилась')+' на <b>'+pc(Math.abs(p))+'</b>: с '+fmt(R2)+' до '+fmt(R3)+M+' ('+sg(d)+').';
 if(comp.length>1&&d>0)s+=' Больше всего прибавил <b>'+top.name+'</b>: '+sg(top.r3-top.r2)+M+', это '+pc((top.r3-top.r2)/d*100,0)+' всего роста.';
 if(agro&&!o.includeAgro)s+=' Вектор-Агро не учитывали: по III кварталу у неё есть только июль и август.';
 if(agro&&o.includeAgro)s+=' <b>Это сравнение неточное:</b> у Вектор-Агро в III квартале только два месяца из трёх, поэтому рост занижен.';
 var evT=EV('Выручка: сравнение II и III кв.',{rows:ids,cols:['r2','r3'],hl:[].concat.apply([],rows(comp).map(function(i){return [i+'.r2',i+'.r3']})),formula:['II кв.: '+comp.map(function(c){return fmt(c.r2)}).join(' + ')+' = '+fmt(R2),'III кв.: '+comp.map(function(c){return fmt(c.r3)}).join(' + ')+' = '+fmt(R3),'Изменение: '+sg(d)+' ('+sg(p,1)+' %)'].concat(agro&&!o.includeAgro?['Вектор-Агро не включена (неполный период)']:[]),notes:staleNote(rows(comp)).concat(agro&&!o.includeAgro?[FACTS.agro]:[])});
 var evTop=EV(top.name+': вклад в рост выручки',{rows:rows(comp),cols:['r2','r3'],hl:[top.id+'.r2',top.id+'.r3'],formula:[top.name+': '+fmt(top.r3)+' − '+fmt(top.r2)+' = '+sg(top.r3-top.r2),'Доля в приросте: '+sg(top.r3-top.r2)+' ÷ '+sg(d)+' = '+pc((top.r3-top.r2)/(d||1)*100,0)],notes:staleNote([top.id])});
 var fs=[{t:'Выручка '+who+': с '+fmt(R2)+' до '+fmt(R3)+M+', <b>'+sg(d)+' ('+sg(p,1)+' %)</b>.',ev:evT,k:'Посчитано по данным учёта'}];
 if(comp.length>1)fs.push({t:'Больше всего прибавил <b>'+top.name+'</b>: '+sg(top.r3-top.r2)+M+' ('+sg((top.r3-top.r2)/top.r2*100,1)+' %).'+(top.id==='torg'?' Но денег Торг получил только 590'+M+' — рост ушёл в долг «Меридиана».':''),ev:top.id==='torg'?EV('Вектор-Торг: рост выручки и поступления',{rows:['torg'],cols:['r2','r3','cash3','ar3'],hl:['torg.r2','torg.r3','torg.cash3','torg.ar3'],formula:['Выручка: 825 − 610 = +215','Не поступило деньгами: 825 − 590 = 235'],facts:[FACTS.torg]}):evTop,k:'Посчитано по данным учёта'});
 if(agro)fs.push({t:'Вектор-Агро: во II квартале 160, в III — 115, но это <b>только июль и август</b>. Если сравнить напрямую, получится ложное падение на 28 %. '+(o.includeAgro?'Сейчас Агро учтена — по вашей просьбе.':'Поэтому в сравнение её не включаем.'),ev:EV('Вектор-Агро: неполный период',{rows:['agro'],cols:['r2','r3'],hl:['agro.r2','agro.r3'],formula:['115 ÷ 160 − 1 = −28 % — некорректно: 2 мес. против 3','Досчитывать сентябрь система не будет: данных нет'],notes:[FACTS.agro]}),k:'Оговорка по данным',tone:'warn'});
 if(rows(comp).indexOf('log')>=0)fs.push({t:'Данные Вектор-Логистик не обновлялись 12 дней, её прирост ('+sg(245-230)+M+') может измениться.',ev:EV('Вектор-Логистик: устаревшие данные',{rows:['log'],cols:['r2','r3'],hl:['log.r2','log.r3'],formula:['245 − 230 = +15'],notes:[FACTS.log]}),k:'Оговорка по данным',tone:'warn'});
 var shown=set;
 return {
  title:QS[2].text,scope:(comp.length)+' из '+set.length+' '+(set.length===1?'компании':'компаний')+' в сравнении · II–III кв. 2026',
  warns:dqWarn(ids,{agro:o.includeAgro?'<b>Агро включена в сравнение по вашей просьбе — итог занижен.</b>':'Поэтому в сравнение её не включаем.'}),
  summary:s,
  kpis:[
   {l:'Выручка II кв.',v:fmt(R2),u:'млн ₽',s:comp.length+' '+(comp.length===1?'компания':'компаний'),ev:evT},
   {l:'Выручка III кв.',v:fmt(R3),u:'млн ₽',s:o.includeAgro&&agro?'включая Агро за 2 мес.':(agro?'без Вектор-Агро':''),ev:evT,tone:o.includeAgro&&agro?'warn':''},
   {l:'Изменение',v:sg(d),u:'млн ₽',s:sg(p,1)+' % к II кв.',ev:evT},
   agro?{l:'Вектор-Агро (отдельно)',v:'160 → 115*',u:'',s:'* III кв. — только июль–август',ev:fs[fs.length-1-(rows(comp).indexOf('log')>=0?1:0)].ev,tone:'warn'}:{l:'Лидер по приросту',v:top.name.replace('Вектор-',''),u:'',s:sg(top.r3-top.r2)+M,ev:evTop}
  ],
  chart:{t:'Выручка по компаниям, млн ₽',legend:[{n:'II кв.',c:'var(--s1)'},{n:'III кв.',c:'var(--s2)'}].concat(agro?[{n:'III кв. неполный (июль–август)',hatch:true}]:[]),
   svg:vbars({cats:shown.map(function(c){return c.name}),series:[{name:'II кв.',color:'#aab6cf',vals:shown.map(function(c){return c.r2})},{name:'III кв.',color:'#2f5bea',partialFill:true,vals:shown.map(function(c){return c.r3})}],partial:shown.map(function(c,i){return c.partial?i:-1}).filter(function(i){return i>=0}),sub:shown.map(function(c){return c.stale?'данные 12 дн. назад':''})}),
   note:'Наведите на столбец, чтобы увидеть значение.'},
  findings:fs,
  method:'<b>Как считали.</b> Сравниваем только компании, у которых есть данные за оба квартала целиком. Неполные периоды показываем отдельно и не досчитываем.',
  chips:[o.includeAgro?'Без Вектор-Агро':'Включи Вектор-Агро','Только торговые компании','Сравни с прошлым годом','Покажи по месяцам']
 };
}

/* --- Вопрос 4 --- */
function bQ4(o){
 var set=scopeOf(o),ids=rows(set),PEN=sum(set,'pen3'),T3=sum(set,'t3'),P3=sum(set,'paid3'),late=T3-P3;
 var withP=set.filter(function(c){return c.pen3>0}),agro=ids.indexOf('agro')>=0;
 var s;
 if(!withP.length)s='У '+(set.length===1?set[0].name:'выбранных компаний')+' пеней в III квартале нет: налоги заплачены вовремя'+(agro?' (по Вектор-Агро — только за июль и август)':'')+'.';
 else{
  s=(agro?'Не меньше ':'')+'<b>'+fmt(PEN,1)+M+'</b> пеней: '+withP.map(function(c){return c.name+' — '+fmt(c.pen3,1)}).join(', ')+'. ';
  s+='Их начислили за налоги, заплаченные с опозданием ('+withP.map(function(c){return fmt(c.t3-c.paid3)}).join(' и ')+M+'). Денег не хватило, потому что покупатели не расплатились: их долг вырос на '+withP.map(function(c){return fmt(c.ar3-c.ar2)}).join(' и ')+M;
  s+=(withP.some(function(c){return c.id==='torg'||c.id==='stroy'})?', в основном за счёт ООО «Меридиан».':'.');
  if(agro)s+=' По Вектор-Агро нет данных за сентябрь, поэтому сумма может оказаться больше.';
 }
 var evAll=EV('Пени и просрочка налогов, III кв.',{rows:ids,cols:['t3','paid3','pen3'],hl:[].concat.apply([],ids.map(function(i){return [i+'.pen3']})).concat([].concat.apply([],withP.map(function(c){return [c.id+'.t3',c.id+'.paid3']}))),formula:['Пени: '+set.map(function(c){return fmt(c.pen3,1)}).join(' + ')+' = '+fmt(PEN,1),'Не уплачено в срок = налоги − уплачено в срок = '+fmt(T3)+' − '+fmt(P3)+' = '+fmt(late)],notes:staleNote(ids)});
 var fs=withP.map(function(c){
  return {t:'<b>'+c.name+':</b> пени '+fmt(c.pen3,1)+M+'. С опозданием заплачено '+fmt(c.t3-c.paid3)+' из '+fmt(c.t3)+M+' налогов: покупатели заплатили '+fmt(c.cash3)+' при выручке '+fmt(c.r3)+', их долг вырос с '+fmt(c.ar2)+' до '+fmt(c.ar3)+'.',
   ev:EV(c.name+': пени и их причина',{rows:[c.id],cols:['r3','cash3','ar2','ar3','t3','paid3','pen3'],hl:[c.id+'.r3',c.id+'.cash3',c.id+'.ar2',c.id+'.ar3',c.id+'.t3',c.id+'.paid3',c.id+'.pen3'],formula:['Не уплачено в срок: '+c.t3+' − '+c.paid3+' = '+(c.t3-c.paid3),'Не поступило деньгами: '+c.r3+' − '+c.cash3+' = '+(c.r3-c.cash3),'Пени: '+fmt(c.pen3,1)],facts:c.id==='torg'?[FACTS.torg]:c.id==='stroy'?[FACTS.stroy]:[]}),k:'Учёт + сведения от компании',tone:'bad'};
 });
 if(ids.indexOf('prom')>=0)fs.push({t:'Вектор-Пром: налоги выросли до 112'+M+' из-за планового погашения отсрочки (38), но <b>заплачены вовремя — пеней нет</b>.',ev:EV('Вектор-Пром: налоги уплачены в срок',{rows:['prom'],cols:['t3','paid3','pen3'],hl:['prom.t3','prom.paid3','prom.pen3'],formula:['112 − 112 = 0 не уплачено в срок','Пени: 0'],facts:[FACTS.prom]}),k:'Учёт + сведения от компании'});
 if(agro)fs.push({t:'Вектор-Агро: пеней нет, но это только за июль и август. <b>Про сентябрь не знаем</b>, поэтому итог — «не меньше».',ev:EV('Вектор-Агро: неполные данные по пеням',{rows:['agro'],cols:['t3','paid3','pen3'],hl:['agro.t3','agro.paid3','agro.pen3'],formula:['Данные за июль–август: пени 0'],notes:[FACTS.agro]}),k:'Оговорка по данным',tone:'warn'});
 return {
  title:QS[3].text,scope:set.length+' '+(set.length===1?'компания':'компаний')+' · III кв. 2026',
  warns:dqWarn(ids,{agro:'Поэтому итог по пеням — «не меньше».'}),
  summary:s,
  kpis:[
   {l:'Пени за III кв.',v:(agro?'≥ ':'')+fmt(PEN,1),u:'млн ₽',s:withP.map(function(c){return c.name.replace('Вектор-','')+' '+fmt(c.pen3,1)}).join(' · ')||'нет',ev:evAll,tone:PEN>0?'bad':''},
   {l:'Налоги с опозданием',v:fmt(late),u:'млн ₽',s:T3?pc(late/T3*100,0)+' из '+fmt(T3)+' к уплате':'',ev:evAll,tone:late>0?'bad':''},
   {l:'Компаний с пенями',v:withP.length+' из '+set.length,u:'',s:withP.map(function(c){return c.name.replace('Вектор-','')}).join(', '),ev:evAll},
   {l:'Рост долга покупателей у них',v:withP.length?sg(sum(withP,'ar3')-sum(withP,'ar2')):'—',u:withP.length?'млн ₽':'',s:withP.length?'главный покупатель — «Меридиан»':'',ev:withP.length?fs[0].ev:evAll}
  ],
  chart:{t:'Налоги III кв.: заплачено вовремя и с опозданием, млн ₽',legend:[{n:'Вовремя',c:'var(--s1)'},{n:'С опозданием',c:'var(--s3)'}],
   svg:stacked({items:set.slice().sort(function(a,b){return (b.t3-b.paid3)-(a.t3-a.paid3)||b.t3-a.t3}).map(function(c){return {label:c.name,parts:[{v:c.paid3,color:'#aab6cf',name:'Вовремя'},{v:c.t3-c.paid3,color:'#e8590c',name:'С опозданием'}],tail:c.partial?'пени: н/д за сентябрь':(c.pen3>0?'пени '+fmt(c.pen3,1)+' млн ₽':'пеней нет'),tailWarn:c.partial}})}),
   note:'Пени появились только там, где налоги заплатили с опозданием.'},
  findings:fs,
  method:'<b>Как считали.</b> Пени взяты из учёта за III квартал. Сколько дней длилась просрочка, в данных нет, поэтому пени не пересчитываем, а берём фактическую сумму.',
  chips:['Только Вектор-Торг','Почему не хватило средств?','Сравни с прошлым годом']
 };
}

/* --- Вопрос 5 --- */
function bQ5(o){
 var t=byId('torg'),s=byId('stroy'),rev=t.r3+s.r3,R3=sum(CO,'r3');
 var evM=EV('ООО «Меридиан»: зависимость Вектор-Торг и Вектор-Строй',{rows:['torg','stroy'],cols:['r3','ar2','ar3'],hl:['torg.ar3','stroy.ar3','torg.r3','stroy.r3'],formula:['Торг: 65 % × 330 = 214,5 млн ₽ ДЗ «Меридиана»','Строй: «Меридиан» — основной заказчик; ДЗ 195, доля «Меридиана» не указана','Выручка двух компаний: 825 + 405 = '+fmt(rev)+' ('+pc(rev/R3*100,0)+' выручки группы за III кв.)'],facts:[FACTS.torg,FACTS.stroy],notes:['Выручка группы за III кв. включает Агро за 2 месяца.']});
 var evCov=EV('Покрытие данных о контрагентах',{rows:rows(CO),cols:['ar3'],hl:['torg.ar3','stroy.ar3'],formula:['Сведения о покупателях есть: Вектор-Торг, Вектор-Строй','Нет: Вектор-Пром, Вектор-Логистик, Вектор-Сервис, Вектор-Агро','ДЗ без расшифровки по покупателям: 155 + 47 + 14 + 35 = 251 млн ₽'],notes:['Других общих контрагентов система не может ни подтвердить, ни исключить.']});
 return {
  title:QS[4].text,scope:'6 компаний · сведения о покупателях — 2 из 6',
  warns:['<b>Данные неполные:</b> кто покупатели, известно только у Вектор-Торг и Вектор-Строй. По остальным четырём компаниям разбивки долга по покупателям нет, поэтому других общих контрагентов мы не можем ни подтвердить, ни исключить.'],
  summary:'<b>Да, это ООО «Меридиан».</b> Он должен <b>Вектор-Торг</b> около 214,5'+M+' — 65 % всего долга её покупателей — и с июля платит через 90 дней вместо 30. Для <b>Вектор-Строй</b> он главный заказчик. Эти две компании дают '+pc(rev/R3*100,0)+' выручки группы, и обе уже заплатили налоги с опозданием. Про покупателей остальных четырёх компаний данных нет — общие контрагенты могут быть и там.',
  kpis:[
   {l:'Общий контрагент',v:'«Меридиан»',u:'',s:'Торг + Строй',ev:evM,tone:'bad'},
   {l:'ДЗ «Меридиана» в Торге',v:'≈214,5',u:'млн ₽',s:'65 % от 330 · отсрочка 90 дн.',ev:evM,tone:'bad'},
   {l:'ДЗ Вектор-Строй',v:'195',u:'млн ₽',s:'доля «Меридиана» не указана',ev:evM},
   {l:'Покрытие данных',v:'2 из 6',u:'компаний',s:'есть сведения о покупателях',ev:evCov,tone:'warn'}
  ],
  chart:{t:'Кто из компаний группы зависит от ООО «Меридиан»',legend:[{n:'Подтверждённая зависимость',c:'var(--s3)'},{n:'Нет данных о покупателях',c:'',dash:true}],svg:depGraph(),note:'Толщина линии — величина подтверждённой задолженности.'},
  findings:[
   {t:'<b>Вектор-Торг:</b> 65 % долга покупателей на 30.09 (около 214,5 из 330'+M+') — это ООО «Меридиан»; с июля он платит через 90 дней вместо 30. За квартал долг вырос в 3,5 раза.',ev:EV('Вектор-Торг и «Меридиан»',{rows:['torg'],cols:['ar2','ar3'],hl:['torg.ar2','torg.ar3'],formula:['65 % × 330 = 214,5'],facts:[FACTS.torg]}),k:'Сведения от компании',tone:'bad'},
   {t:'<b>Вектор-Строй:</b> главный заказчик — ООО «Меридиан». Долг покупателей вырос со 120 до 195'+M+', но сколько из него приходится на «Меридиан», в данных нет.',ev:EV('Вектор-Строй и «Меридиан»',{rows:['stroy'],cols:['ar2','ar3'],hl:['stroy.ar2','stroy.ar3'],formula:['ΔДЗ = 195 − 120 = +75'],facts:[FACTS.stroy],notes:['Доля «Меридиана» в ДЗ Строя не указана — оценка не делается.']}),k:'Сведения от компании',tone:'bad'},
   {t:'Зависимость уже ударила: обе компании заплатили налоги с опозданием (33 и 16'+M+') и получили пени (1,9 и 0,8).',ev:EV('Последствия зависимости',{rows:['torg','stroy'],cols:['t3','paid3','pen3'],hl:['torg.t3','torg.paid3','torg.pen3','stroy.t3','stroy.paid3','stroy.pen3'],formula:['Торг: 74 − 41 = 33, пени 1,9','Строй: 46 − 30 = 16, пени 0,8']}),k:'Посчитано по данным учёта',tone:'bad'},
   {t:'По Вектор-Пром, Логистик, Сервис и Агро нет разбивки долга по покупателям — <b>251'+M+' долга без данных о контрагентах</b>.',ev:evCov,k:'Оговорка по данным',tone:'warn'}
  ],
  options:optionsMeridian(),
  method:'<b>Как считали.</b> Считаем, что компания зависит от контрагента, если на него приходится большая доля долга покупателей или он её главный заказчик. Для полной проверки нужна разбивка долга по покупателям во всех 6 компаниях.',
  chips:['Почему не хватило средств на налоги?','Только Вектор-Строй','Сравни с прошлым годом']
 };
}

var BUILD={q1:bQ1,q2:bQ2,q3:bQ3,q4:bQ4,q5:bQ5};
function defaults(q){return q==='q2'?{metric:'share',oneoff:false}:q==='q3'?{includeAgro:false}:{}}
function labels(q,o){
 var l=[];
 if(o.only)l.push('Только: '+o.only.map(function(i){return byId(i).name}).join(', '));
 if(o.exclude)l.push('Без: '+o.exclude.map(function(i){return byId(i).name}).join(', '));
 if(q==='q3'&&o.includeAgro)l.push('С Вектор-Агро (2 мес.)');
 if(q==='q2'&&o.metric==='abs')l.push('В рублях');
 if(q==='q2'&&o.oneoff&&scopeOf(o).some(function(c){return c.id==='prom'}))l.push('С разовым платежом Пром');
 return l;
}

/* ================== РАЗБОР УТОЧНЕНИЙ ================== */
var CMAP=[['prom',/пром|производ/],['torg',/торг/],['log',/логист/],['serv',/сервис/],['stroy',/строй|строит/],['agro',/агро|сельск/]];
function findCos(t){var r=[];CMAP.forEach(function(m){if(m[1].test(t))r.push(m[0])});return r}
function matchQ(t){
 t=t.toLowerCase();
 if(/пен/.test(t))return 'q4';
 if(/нагрузк/.test(t))return 'q2';
 if(/не хватил|нехватк|в срок|не уплат/.test(t))return 'q1';
 if(/контрагент|завися|зависит|меридиан|покупател/.test(t))return 'q5';
 if(/выручк/.test(t))return 'q3';
 return null;
}
function refine(text){
 var t=text.toLowerCase().trim(),q=S.qid,o=JSON.parse(JSON.stringify(S.o));
 if(!t)return null;
 if(/прошл\w*\s+год|2025|год назад|г\/г|прошлогод/.test(t))return {no:true,r:'Данных за 2025 год в системе нет — загружены только II и III кварталы 2026 года. Могу сравнить II и III кв. 2026. Чтобы сравнивать с прошлым годом, нужно подключить данные учёта за 2025 год.'};
 if(/месяц|помесяч|сентябр|июл|август/.test(t))return {no:true,r:'Помесячной разбивки в данных нет — только итоги кварталов. Отдельно известно лишь, что III кв. Вектор-Агро — это июль и август.'};
 if(/прогноз|досчит|экстрапол|оцени/.test(t))return {no:true,r:'Досчитывать недостающие данные (например, сентябрь Вектор-Агро) я не буду: каждый вывод должен опираться на фактические данные. Покажу результат, когда данные поступят.'};
 if(/сброс|все компании|исходн|отмени/.test(t)){S.o=defaults(q);return {r:'Вернул ответ к исходному виду.'}}
 if(/меридиан/.test(t)&&q!=='q5')return {go:'q5',r:'Открываю ответ про общих контрагентов — там вся информация по ООО «Меридиан».'};
 if(/не хватил|почему.*налог|средств/.test(t)&&q!=='q1')return {go:'q1',r:'Это отдельный вопрос — открываю ответ.'};
 if(q==='q3'&&/агро|сельск/.test(t)){
  if(/без|исключ|убери/.test(t)){o.includeAgro=false;if(o.exclude){o.exclude=o.exclude.filter(function(i){return i!=='agro'});if(!o.exclude.length)delete o.exclude}S.o=o;return {r:'Убрал Вектор-Агро из сравнения: у неё неполный III квартал.'}}
  if(/включ|добав|учти|с агро|вместе/.test(t)){o.includeAgro=true;delete o.exclude;if(o.only&&o.only.indexOf('agro')<0)delete o.only;S.o=o;return {r:'Включил Вектор-Агро в сравнение. Обратите внимание: её III кв. — только июль и август, поэтому итог занижен. Отметил это в ответе.'}}
 }
 if(q==='q2'){
  if(/рубл|абсолют|сумм|млн/.test(t)){o.metric='abs';S.o=o;return {r:'Показываю изменение налогов в рублях. Учтите: в рублях налоги растут вместе с выручкой — для сравнения компаний разного размера точнее доля.'}}
  if(/дол|процент|%|п\.п/.test(t)){o.metric='share';S.o=o;return {r:'Показываю изменение доли налогов в выручке, п.п.'}}
  if(/разов|отсроч|погашен/.test(t)){o.oneoff=!/без|исключ/.test(t);S.o=o;return {r:o.oneoff?'Включил разовый платёж Вектор-Пром (38 млн ₽) в расчёт. Лидер меняется на Вектор-Пром — но это не отражает текущую нагрузку.':'Исключил разовый платёж Вектор-Пром (38 млн ₽) из расчёта.'}}
 }
 var cos=findCos(t);
 if(cos.length){
  if(q==='q1'||q==='q5')return {no:true,r:'Этот ответ — о группе в целом, и он уже показывает вклад каждой компании. Детальнее по компаниям можно посмотреть в вопросах о выручке, налоговой нагрузке или пенях.'};
  var trade=/торгов/.test(t)&&cos.length===1&&cos[0]==='torg';
  if(/без|кроме|исключ|убери/.test(t)){delete o.only;o.exclude=cos;if(q==='q3'&&cos.indexOf('agro')>=0)o.includeAgro=false}
  else{delete o.exclude;o.only=cos;if(q==='q3'&&cos.indexOf('agro')>=0&&cos.length===1)o.includeAgro=true}
  if(!scopeOf(o).length)return {no:true,r:'После этого уточнения не остаётся ни одной компании. Попробуйте другое.'};
  S.o=o;
  return {r:(trade?'В группе одна торговая компания — Вектор-Торг (оптовая торговля). ':'')+(o.exclude?'Исключил: ':'Показываю только: ')+cos.map(function(i){return byId(i).name}).join(', ')+'.'};
 }
 return {no:true,r:'Не понял уточнение. Можно выбрать компании («только Вектор-Торг», «без Агро»), '+(q==='q2'?'показать в рублях или учесть разовый платёж, ':'')+'или нажать одну из подсказок ниже.'};
}

var S={qid:null,o:{}};
function refineWith(text,q,o){S.qid=q;S.o=JSON.parse(JSON.stringify(o));var r=refine(text);r.o=S.o;return r}
var REL={q1:['q4','q5'],q2:['q1','q3'],q3:['q1','q2'],q4:['q1','q5'],q5:['q1','q4']};

export {CO,COLS,PARTIAL_COLS,FACTS,QS,TYPICAL,byId,fmt,sg,pc,esc,strip,rows,BUILD,defaults,labels,matchQ,refineWith,REL};
