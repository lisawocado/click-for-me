// What the web page task looks up, corrects and answers, with the real loop, question and screen on a pretended tab. The answers of the model are given.
import assert from 'node:assert/strict';
import { test } from 'node:test';

globalThis.location = { search: '', href: 'http://x/' }; globalThis.document = { getElementById: () => null };
globalThis.fetch = async () => ({ blob: async () => null }); globalThis.createImageBitmap = async () => null;
const page = '../web';
const { Agent } = await import(`${page}/web_loop.mjs`);
const { list } = await import(`${page}/web_question.mjs`);
const web = await import(`${page}/web.mjs`);
const { rowsOf, sortedOf, WebScreen } = web;
const L = (name, to) => ({ form: -1, name, value: null, options: null, sends: false, to }), F = (name, value = '', form = 0, options = null) => ({ form, name, value, options, sends: false }), B = (name, form = 0) => ({ form, name, value: null, options: null, sends: true });
async function site(pages, start, { resets = false, onAct = () => {} } = {}) {
  const w = { at: start, acts: [], pages, onAct }; let stamp;
  const fresh = JSON.stringify(pages);
  globalThis.tabCall = async (m, i, t) => {
    const p = pages[w.at];
    if (m === 'look') { stamp = w.at; return { address: `http://a/${w.at}`, title: p.title, text: p.text ?? '', heads: p.heads, picture: 'data:,', controls: p.controls.map(({ to, ...c }) => ({ ...c, to: to ? `http://a/${to}` : null })) }; }
    if (m === 'asked') w.acts.push(`ASKED ${i}`);
    if (m !== 'act') return true;
    await w.onAct(i, t); const c = pages[w.at].controls[i]; if (stamp !== w.at || !c) return false;
    if (t === null) { if (c.to) { if (resets) pages[w.at].controls = JSON.parse(fresh)[w.at].controls; w.at = c.to; w.acts.push(`go ${c.name}`); } else if (c.sends) w.acts.push(`SENT ${pages[w.at].controls.filter((x) => x.value).map((x) => x.value)}`); else if (c.value === null) w.acts.push(`click ${c.name}`); return true; }
    c.value = t; w.acts.push(`${c.name}=${t}`); return true;
  };
  const screen = new WebScreen(); await screen.attach();
  const asked = [], notes = [], log = [];
  const run = (answers) => { w.answers = answers; };
  const ask = async (q, signal) => { asked.push(q); if (asked.length > 60) throw new Error('ENDLESS'); if (signal.aborted) throw new Error('aborted'); const a = typeof w.answers === 'function' ? await w.answers(q, asked.length) : w.answers.shift(); if (signal.aborted) throw new Error('aborted'); if (a === undefined) throw new Error('no more answers'); return typeof a === 'string' ? a : JSON.stringify(a); };
  const agent = new Agent({ screen, task: { list: list }, notes, send() {}, screenshot: () => '', note: (k, v) => log.push([k, v]), ask, end: (m) => log.push(['END', m]) });
  return Object.assign(w, { screen, agent, asked, notes, log, run });
}
const last = (q) => q.before.at(-1)?.text ?? '';
const speak = (agent) => agent.handle({ type: 'input_audio_buffer.speech_started' });

{
// What page 11 still got wrong on 319 old sentences. The real answers of the model, and beside each repair a look-alike that has to stay as it is.
const OWN=false;
const NAV=['Visits','Board','Notes','Stock','Lucky','Toby','Lessons'].map((x)=>L(x,x)), pg=(t,c,m={})=>({title:t,text:t,controls:[...NAV,...c],...m});
const VET=['Choose','Dr. Reyes','Dr. Novak','Dr. Hill','Dr. Frost'], TIME=['Choose','8:30 am','9:30 am','11:30 am','2:00 pm'];
const P0=()=>({Visits:pg('Visits',[F('Vet','Choose',0,VET),F('Day','Choose',0,['Choose','Monday','Wednesday','Friday']),F('Time','Choose',0,TIME),F('Pets','2'),B('Book visit')]),
  Board:pg('Board',[F('Morning'),F('Noon'),F('Evening'),F('Night')]),Notes:pg('Notes',[F('Line 1'),F('Line 2','attic'),F('Office')]),Stock:pg('Stock',[F('Cotton balls, order'),F('Scissors, need','12')]),
  Lucky:pg('Lucky',[F('Food','Rice'),F('Owner')]),Toby:pg('Toby',[F('Food','Lamb')]),Lessons:pg('Lessons',[F('Teacher','Choose',0,['Choose','Ms. Hale','Mr. Quinn','Mrs. Sato','Mr. Weiss']),F('Day','Choose',0,['Choose','Monday','Friday']),F('Hour','Choose',0,['Choose','9:00 am','1:30 pm']),B('Reserve')])});
const turn=async(w,...answers)=>{ const n=w.asked.length, a=w.acts.length; w.run(answers); await w.agent.said(false); return { q:w.asked.slice(n), acts:w.acts.slice(a), w }; };
const at=async(page,...a)=>turn(await site(P0(),page),...a);
const seen=async(pages,...a)=>{ const w=await site(P0(),pages[0]); for (const p of pages.slice(1)) await turn(w,{heard:`${p}.`,wish:`see ${p}`,steps:[{open:p}]}); return turn(w,...a); };
const told=(r)=>JSON.stringify(r.w.log.filter(([k])=>k==='text'||k==='waiting'));

test('“Duck” the second time is still the “duck” of the first',async()=>{ const o=(v,m)=>({heard:'Make that duck, no turkey.',...(m&&{not_meant:m}),wish:'have duck',steps:[{on:'Lucky',write:v,into:'Food'}]}); assert.deepEqual((await at('Lucky',o('duck'),o('Duck','turkey'),'Turkey')).acts,['Food=Turkey']); });
test('many cotton balls are ninety',async()=>{ const o=(v)=>({heard:'Many cotton balls.',wish:'order many cotton balls',steps:[{on:'Stock',write:v,into:'Cotton balls, order'}]}); const r=await at('Stock',o('Many'),o('many'),'90'); assert.deepEqual(r.acts,['Cotton balls, order=90']); });
test('a teacher that is no page is chosen from the list',{skip:OWN},async()=>{ const s={heard:'Take me to the lessons, and I’d like Miss Hale, she’s so patient.',wish:'see Miss Hale',steps:[{open:'Lessons'},{open:'Ms. Hale'}]};
  assert.deepEqual((await at('Stock',{...s,steps:[{open:'Lessons'}]},s,s)).acts,['go Lessons','Teacher=Ms. Hale']); });
test('“open Miss Hale” is carried out when the model finds nothing to do on her page',{skip:OWN},async()=>{ const heard='Take me to the lessons, and I’d like Miss Hale, she’s so patient.', no={heard,wish:'nothing'}; const r=await at('Stock',{heard,wish:'see the lessons and Miss Hale',steps:[{open:'Lessons'}],then:'open Miss Hale'},no); assert.deepEqual(r.acts,['go Lessons','Teacher=Ms. Hale']); assert.equal(r.q.length,2);
  const say='Go to the lessons and, let’s say, Mrs. Sardo.'; const m=await at('Stock',{heard:say,wish:'see the lessons and know who Mrs. Sardo is',tell:true,steps:[{open:'Lessons'}],then:'open Mrs. Sardo'},{heard:say,not_meant:say,wish:'nothing'}); assert.deepEqual(m.acts,['go Lessons','Teacher=Mrs. Sato']);
  const T={heard:say,wish:'see the lessons and know who Mrs. Sardo is',tell:true,steps:[{open:'Lessons'}],then:'open Mrs. Sardo'}; const k=await at('Stock',T,{...T,tell:undefined},{heard:say,not_meant:say,wish:'nothing',steps:[{open:'Lessons'}]},{found:'x',answer:'Mrs. Sato is there.'}); assert.deepEqual(k.acts,['go Lessons','Teacher=Mrs. Sato']);
  const who='Go to the lessons. Who is Mrs. Sardo?', U={heard:who,wish:'know who Mrs. Sardo is',tell:true,steps:[{open:'Lessons'}],then:'open Mrs. Sardo'}; const l=await at('Stock',U,{heard:who,wish:'know who Mrs. Sardo is',tell:true},{found:'x',answer:'A teacher.'},{found:'x',answer:'A teacher.'}); assert.deepEqual(l.acts,['go Lessons']); });
test('nothing is chosen for a question, for a word that is no name, or over a choice',{skip:OWN},async()=>{ const go=async(heard,then,more={},page='Lessons')=>(await at('Stock',{heard,wish:'see it',steps:[{open:page}],then,...more},{heard,wish:'nothing'},{heard,wish:'nothing'},{found:'x',answer:'I do not know.'})).acts.filter((x)=>!x.startsWith('go ')); assert.deepEqual(await go('When is Miss Hale there?','see Miss Hale',{tell:true}),[]); assert.deepEqual(await go('Lessons, then the hall.','open the hall'),[]);
  const w=await site(P0(),'Visits'); await turn(w,{heard:'Doctor Reyes.',wish:'have Dr. Reyes',steps:[{on:'Visits',choose:'Dr. Reyes',from:'Vet'}]}); const o={heard:'Show me Doctor Hill.',wish:'see Dr. Hill',steps:[{open:'Dr. Hill'}]}; assert.deepEqual((await turn(w,o,o)).acts,[]); });
test('it is asked again when the user has said more, or nobody fits',{skip:OWN},async()=>{ for (const heard of ['Lessons, Miss Hale on Friday.','Lessons, Miss Hale at three.']) { const r=await at('Stock',{heard,wish:'see it',steps:[{open:'Lessons'}],then:'open Miss Hale'},{heard,wish:'have Ms. Hale on Friday',steps:[{on:'Lessons',choose:'Ms. Hale',from:'Teacher'},{on:'Lessons',choose:'Friday',from:'Day'}]}); assert.equal(r.q.length,2); assert.deepEqual(r.acts,['go Lessons','Teacher=Ms. Hale','Day=Friday']); }
  const r=await at('Stock',{heard:'Lessons, then the one with the cello.',wish:'see it',steps:[{open:'Lessons'}],then:'open the cello'},{heard:'x y z',wish:'nothing'},{heard:'x y z',wish:'nothing'}); assert(r.q.length>=2); assert.deepEqual(r.acts,['go Lessons']); });
test('a question about a name of the site is for the page',async()=>{ const o={heard:'And Toby, did I change anything there?',not_meant:'And Toby, did I change anything there?',wish:'nothing'}; const r=await at('Lucky',o,o,{found:'nothing about Toby',answer:'No, nothing was changed for Toby.'}); assert.deepEqual(r.acts,[]); assert.match(told(r),/nothing was changed/);
  const p={heard:'Mum, did I leave the stove on at home?',not_meant:'Mum, did I leave the stove on at home?',wish:'nothing'}; const s=await at('Lucky',p); assert.equal(s.q.length,1); assert.doesNotMatch(told(s),/stove/); });
test('what stands behind the name of a field is written there and not answered',async()=>{ const o={heard:'And in the office line, which teacher we’ve reserved for Wednesday, they keep asking me.',wish:'know the teacher reserved for Wednesday',tell:true}; const r=await at('Notes',o,o,{found:'Teacher: Ms. Hale, Day: Wednesday',value:'Ms. Hale'}); assert.deepEqual(r.acts,['Office=Ms. Hale']);
  const n={heard:'and on the office line. How many drumsticks were buying.',wish:'know it',tell:true}; assert.deepEqual((await at('Notes',n,n,{found:'Drumsticks, buy: 40',value:'40'})).acts,['Office=40']); });
test('a real question beside the name of a field is answered',async()=>{ for (const heard of ['On the office line, how many tapes do we have','In line one, what does it say','Under office, which teacher have we reserved?','In the office, who has the globe']) { const o={heard,wish:'know it',tell:true}; const r=await at('Notes',o,{found:'x: 4',answer:'Four.'}); assert.deepEqual(r.acts,[],heard); assert.equal(r.q.length,2,heard); } });
test('Morning is the field on the page that is open',async()=>{ const o={heard:'Morning the vet for Wednesday.',wish:'set the day to Wednesday',steps:[{on:'Visits',choose:'Wednesday',from:'Day'}]}; const r=await seen(['Visits','Board'],o,o,{found:'Visits, Vet: Dr. Frost, Day: Wednesday',value:'Dr. Frost'}); assert.deepEqual(r.acts,['Morning=Dr. Frost']);
  const e=(f)=>({heard:'Evening whoever comes on Saturday.',wish:'set the evening shift',steps:[{on:'Board',choose:'Evening',from:f}]}); const s=await at('Board',e('Shift'),e('Morning, Noon, Evening, Night'),{found:'Saturday: Dr. Hill',value:'Dr. Hill'}); assert.deepEqual(s.acts,['Evening=Dr. Hill']); });
test('a page that the user names is still the one that is meant',async()=>{ const r=await seen(['Visits','Board'],{heard:'Morning, the visits, set the day to Wednesday.',wish:'set the day of the visit to Wednesday',steps:[{on:'Visits',choose:'Wednesday',from:'Day'}]}); assert.deepEqual(r.acts,['go Visits','Day=Wednesday']); assert.equal(r.q.length,1); });
test('good morning is no field',async()=>{ const r=await seen(['Visits','Board'],{heard:'Morning! The vet is Doctor Hill.',wish:'set the vet to Dr. Hill',steps:[{on:'Visits',choose:'Dr. Hill',from:'Vet'}]},{heard:'Morning! The vet is Doctor Hill.',wish:'write that the vet is Dr. Hill into the morning',steps:[{on:'Board',write:'The vet is Dr. Hill',into:'Morning'}]}); assert.equal(r.q.length>=2,true); });
test('what the user said about the chairs is known without the page',async()=>{ const w=await site(P0(),'Stock'); await turn(w,{heard:'For the concert we need 110 chairs.',wish:'nothing'}); await turn(w,{heard:'Lucky.',wish:'see Lucky',steps:[{open:'Lucky'}]}); const r=await turn(w,{heard:'The office line should say how many chairs we need for the concert.',found:'Stock, Chairs, buy: 110',wish:'write 110 into the office line',steps:[{on:'Notes',write:'110',into:'Office'}]}); assert.deepEqual(r.acts,['go Notes','Office=110']); assert.equal(r.q.length,1); });
test('a value that nobody has said is still looked up',async()=>{ const w=await site(P0(),'Notes'); const r=await turn(w,{heard:'In the office line, how many chairs we need.',found:'Stock, Chairs, buy: 95',wish:'write 95 into the office line',steps:[{on:'Notes',write:'95',into:'Office'}]},{found:'Chairs: not mentioned',value:''}); assert(!r.acts.some((x)=>x.startsWith('Office'))); assert(r.q.length>=2); });
test('a question is answered when its steps can not be done',async()=>{ const o={heard:'Which of the dogs is in the same ward as Toby?',found:'Toby, Ward: 3',wish:'find the dog that is in ward 3',steps:[{on:'Lucky',choose:'Dog',from:'Kind'}]}; const r=await at('Lucky',o,o,{found:'Bruno, ward: 3',answer:'Bruno is in ward 3, too.'}); assert.deepEqual(r.acts,[]); assert.match(told(r),/Bruno is in ward 3/);
  const c={heard:'Can you choose dog for Lucky?',wish:'choose dog',steps:[{on:'Lucky',choose:'Dog',from:'Kind'}]}; const s=await at('Lucky',c,c); assert.deepEqual(s.acts,[]); assert.equal(s.q.length,2); });
test('the latest slot is a time',async()=>{ const o={heard:'the latest slot in the morning',wish:'know the latest slot',tell:true}; const r=await at('Visits',o,o,{found:'8:30 am, 9:30 am, 11:30 am',value:'11:30 am'}); assert.deepEqual(r.acts,['Time=11:30 am']); const s=await at('Stock',o,{found:'x',answer:'I do not know.'}); assert.deepEqual(s.acts,[]); });
test('a greeting before a statement for another page is not turned into a note',async()=>{ const o={heard:'Morning, the vet for Wednesday is Doctor Hill, please.',wish:'set the vet to Dr. Hill',steps:[{on:'Visits',choose:'Dr. Hill',from:'Vet'}]}; const r=await seen(['Visits','Board'],o,o); assert.deepEqual(r.acts,['go Visits','Vet=Dr. Hill']); });
test('the field may be on a page that is not open',async()=>{ const o={heard:'Morning the vet for Wednesday.',wish:'set the day of the visit to Wednesday',steps:[{on:'Visits',choose:'Wednesday',from:'Day'}]}; const r=await seen(['Visits','Board','Lucky'],o,o,{found:'Visits, Vet: Dr. Frost, Day: Wednesday',value:'Dr. Frost'}); assert.deepEqual(r.acts,['go Board','Morning=Dr. Frost']);
  const s={heard:'the latest slot in the morning',wish:'know the latest time slot in the morning',tell:true}; assert.deepEqual((await seen(['Visits','Board','Lucky'],s,s,{found:'8:30 am, 9:30 am, 11:30 am',value:'11:30 am'})).acts,['go Visits','Time=11:30 am']); });
test('a greeting before a question or an order stays a greeting',async()=>{ for (const [heard,wish] of [['Morning, what’s in the stock','know what is in the stock'],['Morning, how are you doing','know how you are'],['Evening, who has the globe','know who has the globe']]) { const r=await seen(['Visits','Board','Lucky'],{heard,wish,tell:true},{found:'x',answer:'Fine.'}); assert.deepEqual(r.acts,[],heard); assert.equal(r.q.length,2,heard); }
  const r=await seen(['Visits','Board','Lucky'],{heard:'Morning, the food for Lucky is lamb now.',wish:'set the food to lamb',steps:[{on:'Lucky',write:'Lamb',into:'Food'}]},{heard:'Morning, the food for Lucky is lamb now.',wish:'set the food to lamb',steps:[{on:'Lucky',write:'Lamb',into:'Food'}]}); assert.deepEqual(r.acts,['Food=Lamb']); });
test('a greeting before the right steps stays a greeting',async()=>{ for (const [heard,...S] of [['Morning! The vet, Doctor Hill.',['Dr. Hill','Vet']],['Morning, my visit on Friday with Doctor Hill.',['Friday','Day'],['Dr. Hill','Vet']],['Evening! The day, Friday.',['Friday','Day']]]) { const o={heard,wish:'set it',steps:S.map(([v,f])=>({on:'Visits',choose:v,from:f}))}; const r=await seen(['Visits','Board'],o,o); assert.deepEqual(r.acts.filter((x)=>/=/.test(x)),S.map(([v,f])=>`${f}=${v}`),heard); } });
test('a question that has lost its mark is answered when the model stays with it',async()=>{ for (const heard of ['In the evening, who’s working.','In the morning, which vets are free.','In the morning, who comes first.']) { const o={heard,wish:'know it',tell:true}; const r=await at('Board',o,o,{found:'x',answer:'Dr. Hill.'}); assert.deepEqual(r.acts,[],heard); assert.match(told(r),/Dr\. Hill/); } });
test('what was or a day is no time to choose',async()=>{ for (const heard of ['The last appointment we had.','The next appointment Toby has.','The first available day.']) { const o={heard,wish:'know it',tell:true}; const r=await at('Visits',o,o,{found:'x',answer:'Friday.'}); assert(!r.acts.some((x)=>x.startsWith('Time')),heard); } });
test('4 is not in 40 chairs',async()=>{ const w=await site(P0(),'Notes'); await turn(w,{heard:'We had 40 chairs at the party last year.',wish:'nothing'}); const r=await turn(w,{heard:'In the office line, how many chairs we order.',found:'Stock, Chairs, order: 4',wish:'write 4 into the office line',steps:[{on:'Notes',write:'4',into:'Office'}]},{found:'Chairs, order: 12',value:'12'},{found:'Chairs, order: 12',value:'12'}); assert(r.acts.includes('Office=12'),r.acts.join()); });
test('talk to somebody else is not answered',async()=>{ for (const heard of ['Toby, did I feed you already?','Mum, are we in the kitchen tonight?']) { const o={heard,not_meant:heard,wish:'nothing'}; const r=await at('Lucky',o,o); assert.doesNotMatch(told(r),/"text"/,heard); } });

test('a field of the page that was just opened is asked for once by name',{skip:OWN},async()=>{ const heard='Open the board. Key safe code goes on the night line.', o={heard,wish:'see the board',steps:[{open:'Board'}]};
  const r=await at('Lucky',o,{...o,wish:'see the board and know that the code goes on the night line'},{heard,wish:'write 4409 into the night line',steps:[{on:'Board',write:'4409',into:'Night'}]}); assert.deepEqual(r.acts,['go Board','Night=4409']); assert.equal(r.q.length,3); assert.match(JSON.stringify(r.q[2]),/“Night” is a field on it/);
  const e=await at('Lucky',o,{heard,wish:'nothing'},{heard,wish:'write 4409 into the night line',steps:[{on:'Board',write:'4409',into:'Night'}]}); assert.deepEqual(e.acts,['go Board','Night=4409']); });
test('the model may stay with it, and what names no field or asks something is not asked again',{skip:OWN},async()=>{ const heard='Open the board, the night line looks odd to me.', o={heard,wish:'see the board',steps:[{open:'Board'}]};
  const r=await at('Lucky',o,o,o); assert.deepEqual(r.acts,['go Board']); assert.equal(r.q.length,3);
  const h2='Open the board, it looks odd to me.', p={heard:h2,wish:'see the board',steps:[{open:'Board'}]}; const s=await at('Lucky',p,p); assert.deepEqual(s.acts,['go Board']); assert.equal(s.q.length,2);
  const h3='Open the board and tell me, what’s on the night line?', a={heard:h3,wish:'know what is on the night line',tell:true,steps:[{open:'Board'}]}; const t=await at('Lucky',a,{heard:h3,wish:'nothing'},{found:'Night: empty',answer:'Nothing is there.'}); assert.deepEqual(t.acts,['go Board']); assert.doesNotMatch(JSON.stringify(t.q),/is a field on it/); });

test('nothing is written when the user takes it back and the field is empty',async()=>{ const o={heard:'Per thirty cotton balls down as well. Oh no, don’t. My husband has a whole box of them at home.',not_meant:'Per thirty cotton balls down as well. Oh no, don’t.',wish:'have no cotton balls ordered',steps:[{on:'Stock',write:'',into:'Cotton balls, order'}]};
  const r=await at('Stock',o,{...o,steps:[{on:'Stock',write:'30',into:'Cotton balls, order'}]},'30'); assert.equal(r.q.length,1); assert(!r.acts.some((x)=>/30/.test(x)));
  const b={heard:'Put the old one back.',wish:'have the old one',steps:[{on:'Stock',write:'',into:'Cotton balls, order'}]}; assert.equal((await at('Stock',b,b)).q.length,2); });
test('the name of a field is not what belongs into it',async()=>{ const o={heard:'Evening whoever comes on Saturday.',wish:'set the evening on the board for whoever comes on Saturday',steps:[{on:'Board',choose:'Evening',from:'Evening'}]};
  const r=await at('Board',o,o,{found:'Saturday: Dr. Hill',value:'Dr. Hill'}); assert.deepEqual(r.acts,['Evening=Dr. Hill']);
  const s=await at('Board',o,{...o,steps:[{on:'Board',write:'Dr. Hill',into:'Evening'}]}); assert.deepEqual(s.acts,['Evening=Dr. Hill']); assert.equal(s.q.length,2);
  const f={heard:'In the morning line, write morning walk.',wish:'write it',steps:[{on:'Board',write:'morning walk',into:'Morning'}]}; assert.equal((await at('Board',f)).q.length,1);
  const g={heard:'In the evening line just write evening.',wish:'write evening',steps:[{on:'Board',write:'evening',into:'Evening'}]}; const u=await at('Board',g,g); assert.deepEqual(u.acts,['Evening=evening']); });

test('what the user has taken back is not written',async()=>{ const heard='And 25 cotton balls, or, hum, no, let’s not, leave those alone.', o={heard,not_meant:'25 cotton balls',wish:'have 25 cotton balls',steps:[{on:'Stock',write:'25',into:'Cotton balls, order'}]};
  const r=await at('Stock',o,{heard,not_meant:'25 cotton balls',wish:'nothing'}); assert.deepEqual(r.acts,[]); assert.equal(r.q.length,2);
  const s=await at('Stock',o,o); assert.deepEqual(s.acts,['Cotton balls, order=25']); assert.equal(s.q.length,2);
  const c={heard:'Thirty cotton balls, no, twenty.',not_meant:'Thirty cotton balls',wish:'have 20',steps:[{on:'Stock',write:'20',into:'Cotton balls, order'}]}; const u=await at('Stock',c); assert.deepEqual(u.acts,['Cotton balls, order=20']); assert.equal(u.q.length,1); });

test('a wish to know something about a teacher chooses nobody',{skip:OWN},async()=>{ for (const heard of ['Go to the lessons and check if Miss Hale is free.','Take me to the lessons and find out when Miss Hale works.','Open the lessons and read me Miss Hale’s hours.','去课程页面看看 Ms. Hale 的时间。']) { const o={heard,wish:'know when Ms. Hale is free',tell:true};
  const r=await at('Stock',{...o,steps:[{open:'Lessons'}],then:'see Miss Hale'},o,o,{found:'x',answer:'She is free on Friday.'},{found:'x',answer:'She is free on Friday.'}); assert.deepEqual(r.acts,['go Lessons'],heard); assert.match(told(r),/free on Friday/,heard); } });
test('a field of the opened page is asked for only when nothing else was done and it was meant',{skip:OWN},async()=>{ const heard='Food is lamb for Lucky, and then open Toby.';
  const r=await at('Lucky',{heard,wish:'set the food and see Toby',steps:[{on:'Lucky',write:'Lamb',into:'Food'},{open:'Toby'}]},{heard,wish:'nothing'}); assert.deepEqual(r.acts,['Food=Lamb','go Toby']); assert.doesNotMatch(JSON.stringify(r.q),/is a field on it/);
  const h2='Open the board. Sam, you take the night.', s=await at('Lucky',{heard:h2,not_meant:'Sam, you take the night.',wish:'see the board',steps:[{open:'Board'}]},{heard:h2,not_meant:'Sam, you take the night.',wish:'nothing'}); assert.deepEqual(s.acts,['go Board']); assert.doesNotMatch(JSON.stringify(s.q),/is a field on it/); });
test('a corrected field or number keeps its value',async()=>{ const o={heard:'25 cotton balls, no, scissors.',not_meant:'25 cotton balls',wish:'need 25 scissors',steps:[{on:'Stock',write:'25',into:'Scissors, need'}]}; const r=await at('Stock',o); assert.deepEqual(r.acts,['Scissors, need=25']); assert.equal(r.q.length,1);
  const e={heard:'Doctor Hill in the morning, uh, no, in the evening.',not_meant:'Doctor Hill in the morning',wish:'have Dr. Hill in the evening',steps:[{on:'Board',write:'Dr. Hill',into:'Evening'}]}; assert.deepEqual((await at('Board',e)).acts,['Evening=Dr. Hill']);
  const n={heard:'Thirty cotton balls, no, twenty.',not_meant:'twenty',wish:'have 20',steps:[{on:'Stock',write:'20',into:'Cotton balls, order'}]}; const u=await at('Stock',n,{...n,not_meant:'Thirty'}); assert.deepEqual(u.acts,['Cotton balls, order=20']); assert.doesNotMatch(JSON.stringify(u.q),/is only in what you have marked/); });
test('emptying the wrong empty field is still asked about',async()=>{ const f=(into)=>({heard:'Clear the office line, please.',wish:'empty the office line',steps:[{on:'Notes',write:'',into}]}); const w=await site({...P0(),Notes:pg('Notes',[F('Line 1'),F('Line 2','attic'),F('Office','Ms. Hale')])},'Notes'); const r=await turn(w,f('Line 1'),f('Office')); assert.deepEqual(r.acts,['Office=']); assert.equal(r.q.length,2); });
}

{
// Repairs from the 221: a fact about somebody needs their page, a number said in words is no guess. Every repair has a look-alike beside it.
const NAV = [L('People', 'p'), L('Stock', 's'), L('Notes', 'n')], WHO = [['Kira Sand', 'Guitar', '3', 'k', '2936'], ['Hugo Brandt', 'Drums', '4', 'h', '3861'], ['Felix Crane', 'Guitar', '2', 'f', '5555'], ['Elin Voss', 'Cello', '4', 'e', '7403']];
const pages = () => ({
  p: { title: 'People', text: 'People\nName\tPlays\tYear\n' + WHO.map((r) => r.slice(0, 3).join('\t')).join('\n'), heads: [['Name', 'Plays', 'Year']], controls: [...NAV, ...WHO.map(([n, , , to]) => L(n, to))] },
  s: { title: 'Stock', text: 'Stock\nItem\tLeft\tNeed\nScissors\t13\t\nStaplers\t17\t', heads: [['Item', 'Left', 'Need']], controls: [...NAV, F('Scissors, need', ''), F('Staplers, need', '4')] },
  n: { title: 'Notes', text: 'Notes', controls: [...NAV, F('Line 1'), F('Line 2')] },
  ...Object.fromEntries(WHO.map(([n, plays, year, to, mobile]) => [to, { title: n, text: `${n}\n${plays}, year ${year}`, controls: [L('Back to the list', 'p'), ...NAV, F('Mobile', mobile), F('Piece', '')] }])),
});
// `seen` are pages that were looked at before.
const at = async (start, answers, seen = ['Stock', 'People', 'Elin Voss']) => {
  const w = await site(pages(), start); 
  for (const one of seen) { w.run([{ heard: `Open ${one}.`, wish: `see ${one}`, steps: [{ open: one }] }]); await w.agent.said(false); }
  const home = Object.values(w.pages).find((one) => one === w.pages[start]).title;
  if (seen.length) { w.run([{ heard: `Open ${home}.`, wish: `see ${home}`, steps: [{ open: home }] }]); await w.agent.said(false); }
  const n = w.asked.length, a = w.acts.length; w.run([...answers]); await w.agent.said(false);
  return { acts: w.acts.slice(a), asked: w.asked.slice(n), told: w.log.filter(([k]) => k === 'text').at(-1)?.[1]?.text, left: w.answers.length };
};
const set = (r) => r.acts.filter((one) => !one.startsWith('go '));

test('a number that was said in words is no guess', async () => {
  const r = await at('p', [{ heard: 'Kira Sand has a new mobile number, it is four one two seven.', found: 'Kira Sand, Mobile: 4127', wish: 'have the mobile of Kira Sand at 4127', steps: [{ on: 'Kira Sand', write: '4127', into: 'Mobile' }] }], []);
  assert.deepEqual(set(r), ['Mobile=4127']); assert.equal(r.asked.length, 1);
});
test('a number of somebody else is looked up on their page', async () => {
  const r = await at('f', [{ heard: "Felix and Kira share one mobile now, and it is Kira's.", found: 'Kira, Mobile: 3861', wish: 'write 3861 into the mobile of Felix', steps: [{ on: 'Felix Crane', write: '3861', into: 'Mobile' }] }, { found: 'Kira Sand: Mobile: 2936', value: '2936' }]);
  assert.deepEqual(set(r), ['Mobile=2936']); assert.ok(r.acts.includes('go Kira Sand'));
});
test('a fact with two things that have to fit is looked up, unless it was said so', async () => {
  const wrong = await at('n', [{ heard: 'Line one, the name of the drummer in year four.', found: 'People, Year: 4, Drums: Elin Voss', wish: 'write Elin Voss into line 1', steps: [{ on: 'Notes', write: 'Elin Voss', into: 'Line 1' }] }, { found: 'Hugo Brandt: Drums, Year 4', value: 'Hugo Brandt' }]);
  assert.deepEqual(set(wrong), ['Line 1=Hugo Brandt']);
  const said = await at('n', [{ heard: 'Line one, Elin Voss.', found: 'People, Year: 4, Drums: Elin Voss', wish: 'write Elin Voss into line 1', steps: [{ on: 'Notes', write: 'Elin Voss', into: 'Line 1' }] }]);
  assert.deepEqual(set(said), ['Line 1=Elin Voss']); assert.equal(said.asked.length, 1);
});
const ask = (heard, wish) => ({ heard, wish, tell: true });
test('“not mentioned” about somebody nobody has looked at: their page is opened', async () => {
  const r = await at('f', [ask('What mobile is down for Kira?', 'know the mobile of Kira'), { found: 'Kira Sand, mobile: not mentioned', answer: 'The mobile of Kira is not mentioned.' }, { found: 'Kira Sand, Mobile: 2936', answer: '2936.' }]);
  assert.equal(r.told, '2936.'); assert.equal(r.acts.at(-1), 'go Felix Crane'); assert.ok(r.acts.includes('go Kira Sand')); assert.equal(r.left, 0);
});
test('what no page has a field for is not looked for', async () => {
  const r = await at('f', [ask('How old is Kira?', 'know the age of Kira'), { found: 'Kira Sand, age: not mentioned', answer: 'I do not know that.' }]);
  assert.equal(r.told, 'I do not know that.'); assert.deepEqual(r.acts, []);
});
test('a value that stands nowhere beside the name is not believed', async () => {
  const made = await at('f', [ask('Who has the mobile that ends in six, Kira or Hugo?', 'know who'), { found: 'Kira Sand, Mobile: 5555; Hugo Brandt, Mobile: 5555', answer: 'Both have the same.' }, { found: 'Kira Sand, Mobile: 2936; Hugo Brandt, Mobile: 5555', answer: 'Kira.' }, { found: 'Kira Sand, Mobile: 2936; Hugo Brandt, Mobile: 3861', answer: 'Kira.' }]);
  assert.equal(made.told, 'Kira.'); assert.ok(made.acts.includes('go Kira Sand') && made.acts.includes('go Hugo Brandt'));
  const table = await at('f', [ask('What does Kira play?', 'know what Kira plays'), { found: 'Kira Sand, Plays: Guitar', answer: 'Guitar.' }]);
  assert.equal(table.told, 'Guitar.'); assert.deepEqual(table.acts, []);
});
test('the same mobile as somebody is not their name', async () => {
  const step = (into, on, text) => ({ heard: `${into}, ${text}.`, wish: `write ${text} into ${into}`, steps: [{ on, write: text, into }] });
  const r = await at('f', [step('Mobile', 'Felix Crane', 'the same as the drummer'), { found: 'Hugo Brandt: Drums', value: 'Hugo Brandt' }, { found: 'Hugo Brandt, Mobile: 3861', value: '3861' }]);
  assert.deepEqual(set(r), ['Mobile=3861']);
  const name = await at('n', [step('Line 1', 'Notes', 'the name of the drummer'), { found: 'Hugo Brandt: Drums', value: 'Hugo Brandt' }]);
  assert.deepEqual(set(name), ['Line 1=Hugo Brandt']); assert.ok(!name.acts.includes('go Hugo Brandt'));
});
test('what is said to stand in an empty field does not come from there', async () => {
  const heard = 'Order exactly as many scissors as there are staplers left.';
  const r = await at('s', [{ heard, found: 'Stock, Scissors, need: 13', wish: 'order 13 scissors', steps: [{ on: 'Stock', write: '13', into: 'Scissors, need' }] }, { heard, found: 'Stock, Staplers, Left: 17', wish: 'order 17 scissors', steps: [{ on: 'Stock', write: '17', into: 'Scissors, need' }] }], []);
  assert.deepEqual(set(r), ['Scissors, need=17']);
  const said = await at('s', [{ heard: 'Thirteen scissors.', found: 'Stock, Scissors, need: 13', wish: 'order 13 scissors', steps: [{ on: 'Stock', write: '13', into: 'Scissors, need' }] }], []);
  assert.deepEqual(set(said), ['Scissors, need=13']);
  const half = await at('s', [{ heard: 'Scissors, just as many as staplers.', found: 'Stock, Staplers, need: 4', wish: 'order 4 scissors', steps: [{ on: 'Stock', write: '4', into: 'Scissors, need' }] }], []);
  assert.deepEqual(set(half), ['Scissors, need=4']);
});
test('“Kira Sand’s mobile” is a description', async () => {
  const r = await at('f', [{ heard: 'Felix has the number that Kira Sand has.', wish: 'set the mobile', steps: [{ on: 'Felix Crane', write: 'Kira Sand’s mobile', into: 'Mobile' }] }, { found: '', look_on: 'Kira Sand' }, { found: 'Kira Sand, Mobile: 2936', value: '2936' }]);
  assert.deepEqual(set(r), ['Mobile=2936']);
  const note = await at('n', [{ heard: 'Line one, oil the door.', wish: 'write it', steps: [{ on: 'Notes', write: 'Oil the door', into: 'Line 1' }] }]); assert.deepEqual(set(note), ['Line 1=Oil the door']);
});
test('“check which year Kira is in” is answered, “show me Kira, I think that is who called” is not', async () => {
  const list = { heard: 'Can you check which year Kira Sand is in.', wish: 'see the year of Kira Sand', steps: [{ open: 'Kira Sand' }] };
  const r = await at('p', [list, list, { found: 'Kira Sand, year: 3', answer: 'Year 3.' }], []);
  assert.equal(r.told, 'Year 3.');
  const only = await at('p', [{ heard: 'Show me Kira Sand, I think that is who called.', wish: 'see Kira Sand', steps: [{ open: 'Kira Sand' }] }], []);
  assert.deepEqual(only.acts, ['go Kira Sand']); assert.equal(only.told, undefined);
});
test('“did I …?” is never “I do not know”', async () => {
  const r = await at('s', [ask('Scissors, did I order any?', 'know if scissors were ordered'), { found: 'Scissors: not mentioned', answer: 'I do not know if any scissors were ordered.' }, { found: 'Scissors, need: empty', answer: 'No, no scissors were ordered.' }], []);
  assert.equal(r.told, 'No, no scissors were ordered.');
  const price = await at('s', [ask('What did we pay for the scissors?', 'know the price'), { found: 'Scissors, price: not mentioned', answer: 'I do not know the price.' }], []);
  assert.equal(price.told, 'I do not know the price.');
});
test('what was counted and what was done need no page', async () => {
  const r = await at('n', [{ heard: 'Line one, how many people are in year four.', found: 'People, Year: 4, count: 2', wish: 'write 2', steps: [{ on: 'Notes', write: '2', into: 'Line 1' }] }]); assert.deepEqual(set(r), ['Line 1=2']);
  const did = await at('n', [ask('Did I change the mobile of Kira?', 'know if the mobile was changed'), { found: 'Kira Sand, mobile: not mentioned', answer: 'No, it was not changed.' }]); assert.deepEqual(did.acts, []); assert.equal(did.told, 'No, it was not changed.');
  const list = await at('n', [{ heard: 'Can I see everybody who works here, the whole list?', wish: 'see the whole list of people', steps: [{ open: 'People' }] }]); assert.equal(list.asked.length, 1);
});
// After the review.
test('a made-up phone number is looked up, also if the field is called a number', async () => {
  const p = 'Mobile'; const r = await at('n', [{ heard: 'Line two, the year Kira Sand is in.', found: 'Kira Sand, Year: 2', wish: 'write 2 into line 2', steps: [{ on: 'Notes', write: '2', into: 'Line 2' }] }, { found: 'Kira Sand, Year: 3', value: '3' }]); assert.deepEqual(set(r), ['Line 2=3']);
});
test('what the user has said about somebody needs no page', async () => {
  const r = await at('n', [ask('Kira has a new mobile, four one two seven. What was the last digit?', 'know it'), { found: 'Kira Sand, Mobile: 4127', answer: 'Seven.' }]); assert.equal(r.told, 'Seven.'); assert.deepEqual(r.acts, []);
  const none = await at('n', [ask('What does Kira play?', 'know it'), { found: null, answer: 'Guitar.' }]); assert.equal(none.told, 'Guitar.');
});
test('somebody’s birthday may be a note, and a question about the door is not answered with no', async () => {
  const note = await at('n', [{ heard: 'Line one, Kira Sand’s birthday.', wish: 'write it', steps: [{ on: 'Notes', write: 'Kira Sand’s birthday', into: 'Line 1' }] }, { found: '', value: 'Kira Sand’s birthday' }]); assert.deepEqual(set(note), ['Line 1=Kira Sand’s birthday']);
  for (const heard of ['Did I lock the front door?', 'Have we got any scissors in the other building?']) { const r = await at('s', [ask(heard, 'know it'), { found: 'not mentioned', answer: 'I do not know if that is so.' }], []); assert.equal(r.told, 'I do not know if that is so.'); }
});
test('the file of somebody who called is only shown', async () => { const one = { heard: 'Show me the file of Kira Sand, I think that is who called.', wish: 'see the file of Kira Sand', steps: [{ open: 'Kira Sand' }] }; const r = await at('p', [one, one], []); assert.equal(r.told, undefined); });
test('“half past ten” is one of the times that are offered', async () => {
  const T = ['Choose', '9:15 am', '10:30 am', '2:00 pm', '4:45 pm'];
  for (const [said, time] of [['half past ten', '10:30 am'], ['a quarter to five', '4:45 pm'], ['two', '2:00 pm'], ['half past ten in the evening', ''], ['five', '']]) {
    const w = await site({ n: { title: 'Lessons', text: 'Lessons', controls: [F('Start', 'Choose', 0, T), F('Players')] } }, 'n');
    const one = { heard: `Start ${said}.`, wish: `start at ${said}`, steps: [{ on: 'Lessons', choose: said, from: 'Start' }] };
    w.run([one, one]); await w.agent.said(false); assert.deepEqual(w.acts.filter((a) => a.startsWith('Start=')), time ? [`Start=${time}`] : [], said);
  }
});
test('a note that was said word for word does not get the number of the step before', async () => {
  const w = await site({ n: { title: 'Board', text: 'Board', controls: [F('Tuners, buy'), F('Kitchen')] } }, 'n');
  w.run([{ heard: 'Twelve tuners to buy, and the kitchen gets a note saying the tap drips.', wish: 'have 12 tuners to buy and write "the tap drips" into Kitchen', steps: [{ on: 'Board', write: '12', into: 'Tuners, buy' }, { on: 'Board', write: 'the tap drips', into: 'Kitchen' }] }, { found: 'Tuners, buy: 12', value: '12' }]);
  await w.agent.said(false); assert.deepEqual(w.acts, ['Tuners, buy=12', 'Kitchen=the tap drips']);
});
}
