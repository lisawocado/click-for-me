// What the web page task understands and does, with the real loop, question and screen on a pretended tab. The answers of the model are given.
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
// Tables, numbers, corrections and comparisons.
const NAV=[L('Stock','s'),L('Notes','n')], ITEMS=[['Paper clips','A1',340],['Staplers','B1',17],['Blue pens','C1',85],['Tape','C2',29],['Batteries','A3',74],['Desk lamps','B3',8]];
const TEXT='Stock\nItem\tShelf\tLeft\tNeed\n'+ITEMS.map((r)=>r.join('\t')+'\t').join('\n'), HEADS=[['Item','Shelf','Left','Need']];
const pages=(need={})=>({s:{title:'Stock',text:TEXT.trim(),heads:HEADS,controls:[...NAV,...ITEMS.map(([n])=>F(`${n}, need`,need[n]??''))]},n:{title:'Notes',text:'Notes',controls:[...NAV,F('Line 1'),F('Line 2')]}});
const refused=(w,n)=>/Your last answer could not be used: (.*)\. If your answer was right/.exec(w.asked[n].instructions)?.[1] ?? '';
test('the last row of a table has its columns, too',()=>{ const t=[]; assert.match(rowsOf(TEXT.trim(),HEADS,t),/Item: Desk lamps; Shelf: B3; Left: 8$/); assert.equal(t[0].rows.length,6); });
test('text after a table is no row of it',()=>{ const t=[]; const full=rowsOf('Item\tShelf\tLeft\nTape\tC2\t29\nPens\tC1\t85\nBack\tHome',[['Item','Shelf','Left']],t); assert.match(full,/\nBack\tHome$/); assert.equal(t[0].rows.length,2); });
test('a table without names of columns stays as it is',()=>{ const t=[]; assert.equal(rowsOf('a\tb\nc\td',[],t),'a\tb\nc\td'); assert.equal(t.length,0); });
test('rows are sorted by numbers and grouped by shelf',()=>{ const t=[]; rowsOf(TEXT.trim(),HEADS,t); const s=sortedOf(t,[F('Tape, need','12'),F('Staplers, need','3')]);
  assert.match(s,/^By Left, lowest first: Desk lamps \(B3\) 8, Staplers \(B1\) 17, Tape \(C2\) 29/); assert.match(s,/Shelf C, by Left, lowest first: Tape \(C2\) 29, Blue pens \(C1\) 85\./); assert.match(s,/By Need, lowest first: Staplers \(B1\) 3, Tape \(C2\) 12\./); });
test('times are sorted by the clock',()=>{ const s=sortedOf([{head:['Room','Time'],rows:[['A','1:30 pm'],['B','11:30 am'],['C','12:15 pm'],['D','8:00 am']]}]); assert.match(s,/D 8:00 am, B 11:30 am, C 12:15 pm, A 1:30 pm/); });
test('a label and its field are told once',async()=>{ const p=pages(); p.n.controls=[...NAV,F('Line 1'),F('Line 1'),F('Line 2','x')]; const w=await site(p,'n'); w.run([{heard:'x',wish:'nothing'}]); await w.agent.said(false); assert.equal(last(w.asked[0]).split('“Line 1”').length,2); });
test('a word for a column of numbers is listened to again',async()=>{ const w=await site(pages({Tape:'12'}),'s'); w.run([{heard:'Many staplers.',wish:'x',steps:[{on:'Stock',write:'Many',into:'Staplers, need'}]},{heard:'Ninety staplers.',wish:'x',steps:[{on:'Stock',write:'90',into:'Staplers, need'}]}]); await w.agent.said(false); assert.match(refused(w,1),/“Many” (is no number, but only numbers stand in need|says no number)/); assert.deepEqual(w.acts,['Staplers, need=90']); });
test('a word for a field that never held numbers is fine',async()=>{ const w=await site(pages(),'n'); w.run([{heard:'x',wish:'x',steps:[{on:'Notes',write:'Many thanks',into:'Line 1'}]}]); await w.agent.said(false); assert.deepEqual(w.acts,['Line 1=Many thanks']); assert.equal(w.asked.length,1); });
test('the last version counts',async()=>{ const w=await site(pages(),'s'); w.run([{heard:'Thirty tapes, no, twenty.',not_meant:'twenty',wish:'x',steps:[{on:'Stock',write:'33',into:'Tape, need'}]},{heard:'Thirty tapes, no, twenty.',not_meant:'thirty',wish:'x',steps:[{on:'Stock',write:'25',into:'Tape, need'}]}]); await w.agent.said(false); assert.match(refused(w,1),/“twenty” is what the user said last/); assert.deepEqual(w.acts,['Tape, need=25']); });
test('what is taken back at the end is taken back',async()=>{ const w=await site(pages(),'s'); w.run([{heard:'Thirty three tapes. The staplers, forget them.',not_meant:'The staplers, forget them.',wish:'x',steps:[{on:'Stock',write:'33',into:'Tape, need'}]}]); await w.agent.said(false); assert.equal(w.asked.length,1); });
test('a comparison in passing is looked up',async()=>{ const p=pages(),w=await site(p,'s'); w.run([{heard:'x',wish:'nothing'}]); await w.agent.said(false); w.run([{heard:'In line two put the thing we have the fewest of.',found:'Stock, Left: Staplers 17',wish:'write Staplers into line two',steps:[{on:'Notes',write:'Staplers',into:'Line 2'}]},{found:'Desk lamps 8',value:'Desk lamps'}]); await w.agent.said(false);
  assert.match(last(w.asked[2]),/the thing we have the fewest of/); assert.match(last(w.asked[2]),/By Left, lowest first: Desk lamps/); assert.deepEqual(w.acts.slice(-1),['Line 2=Desk lamps']); });
test('a comparison that was said with its value needs no look-up',async()=>{ const w=await site(pages(),'n'); w.run([{heard:'Line one: Staplers, the smallest ones.',wish:'x',steps:[{on:'Notes',write:'Staplers',into:'Line 1'}]}]); await w.agent.said(false); assert.equal(w.asked.length,1); });
const P=()=>({r:{title:'Rooms',text:'Rooms',controls:[...NAV,L('Rooms','r'),L('Hugo','h'),F('Day','Monday',0,['Monday','Friday']),F('Time','',0,['8:00 am','11:00 am']),F('People','4')]},n:{title:'Notes',text:'Notes',controls:[...NAV,L('Rooms','r'),L('Hugo','h'),F('Line 1'),F('Line 2')]},s:pages().s,h:{title:'Hugo',text:'Hugo',controls:[...NAV,L('Rooms','r'),F('Piece','Moon'),F('Mobile')]}});
const turn=async(w,...answers)=>{ const n=w.asked.length; w.run(answers); await w.agent.said(false); return w.asked.slice(n); };
const why=(q)=>/Your last answer could not be used: (.*)\. If your answer was right/.exec(q?.instructions)?.[1] ?? '';
test('words that ask for nothing are no question',async()=>{ const w=await site(P(),'n'); const q=await turn(w,{heard:'Line two, the day for the studio.',wish:'know the day for the studio',tell:true},{heard:'Line two, the day for the studio.',wish:'write Monday',steps:[{on:'Notes',write:'Monday',into:'Line 2'}]}); assert.match(why(q[1]),/has not asked a question/); assert.deepEqual(w.acts,['Line 2=Monday']); });
test('a question is a question',async()=>{ for (const heard of ['And what is in line two','Tell me the day.','Is it Friday?','I wonder who has it.','So, who is it.']) { const w=await site(P(),'n'); const q=await turn(w,{heard,wish:'know it',tell:true},{found:'x',answer:'y'}); assert.equal(why(q[1]),'',heard); } });
test('duck, no, turkey',async()=>{ const w=await site(P(),'n'); const q=await turn(w,{heard:'Line one: duck, no turkey.',wish:'x',steps:[{on:'Notes',write:'Duck',into:'Line 1'}]},{heard:'x',wish:'x',steps:[{on:'Notes',write:'Turkey',into:'Line 1'}]}); assert.match(why(q[1]),/“turkey” after “no”/); assert.deepEqual(w.acts,['Line 1=Turkey']); });
test('a word that was said as a number is found, too',async()=>{ const w=await site(P(),'s'); const q=await turn(w,{heard:'Make that thirty tapes, no twenty.',wish:'x',steps:[{on:'Stock',write:'30',into:'Tape, need'}]},{heard:'x',wish:'x',steps:[{on:'Stock',write:'20',into:'Tape, need'}]}); assert.match(why(q[1]),/“20” after “no”.*“30” is not meant/); });
test('the right version is not asked about',async()=>{ const w=await site(P(),'n'); const q=await turn(w,{heard:'Line one: duck, no, turkey.',not_meant:'duck',wish:'x',steps:[{on:'Notes',write:'Turkey',into:'Line 1'}]}); assert.equal(q.length,1); });
test('two pets are 2',async()=>{ const p=P(); p.r.controls.push(F('Pets')); const w=await site(p,'r'); await turn(w,{heard:'x',wish:'x',steps:[{on:'Rooms',write:'two pets',into:'Pets'}]}); assert.deepEqual(w.acts,['Pets=2']); });
test('few is no number',async()=>{ const w=await site(P(),'r'); const q=await turn(w,{heard:'Few people.',wish:'x',steps:[{on:'Rooms',write:'few',into:'People'}]},{heard:'Three people.',wish:'x',steps:[{on:'Rooms',write:'3',into:'People'}]}); assert.match(why(q[1]),/“few” says no number/); assert.deepEqual(w.acts,['People=3']); });
test('the page knows what “the same” was when the model stays with its answer',async()=>{ const w=await site(pages(),'s'); await turn(w,{heard:'Twelve tapes.',wish:'x',steps:[{on:'Stock',write:'12',into:'Tape, need'}]}); const a={heard:'Same for the staplers.',found:'Staplers, Left: 17',wish:'x',steps:[{on:'Stock',write:'17',into:'Staplers, need'}]}; await turn(w,a,a); assert.deepEqual(w.acts,['Tape, need=12','Staplers, need=12']); });
test('unless the user has named the column',async()=>{ const w=await site(pages(),'s'); await turn(w,{heard:'Twelve tapes.',wish:'x',steps:[{on:'Stock',write:'12',into:'Tape, need'}]}); const a={heard:'Staplers, the same number as we have left.',found:'Staplers, Left: 17',wish:'x',steps:[{on:'Stock',write:'17',into:'Staplers, need'}]}; await turn(w,a,a); assert.deepEqual(w.acts,['Tape, need=12','Staplers, need=17']); });
test('a time that is only described is looked up when no step comes',async()=>{ const w=await site(P(),'r'); const a={heard:'Friday, same time as the last one.',wish:'set the day of the rooms to Friday, the time to the same as the last one, and nothing else',steps:[{on:'Rooms',choose:'Friday',from:'Day'}]}; const q=await turn(w,a,a,{found:'11:00 am',value:'11:00 am'}); assert.match(last(q[2]),/the same as the last one/); assert.deepEqual(w.acts,['Day=Friday','Time=11:00 am']); });
test('the old one is not the one that is there, on another page either',async()=>{ const w=await site(P(),'h'); await turn(w,{heard:'x',wish:'x',steps:[{open:'Rooms'}]},{heard:'x',wish:'nothing'}); const q=await turn(w,{heard:'Put his old piece back in.',wish:'x',steps:[{on:'Hugo',write:'Moon',into:'Piece'}]},{heard:'x',wish:'x',steps:[{on:'Hugo',write:'Snow',into:'Piece'}]}); assert.match(why(q[1]),/Nothing would change/); });
}

{
// What the third review found: right answers that were refused or changed, sorted rows that were not true, and answers that were cut.
const NAV=['Stock','Notes','Rooms','Lucky','Shop'].map((x)=>L(x,x)), pg=(title,controls,more={})=>({title,text:title,controls:[...NAV,...controls],...more});
const ITEMS=[['Paper clips','A1',340],['Staplers','B1',17],['Tape','C2',29],['Mugs','C1',9]];
const P=()=>({Stock:pg('Stock',ITEMS.map(([n])=>F(`${n}, need`)),{text:'Stock\nItem\tShelf\tLeft\tNeed\n'+ITEMS.map((r)=>r.join('\t')+'\t').join('\n').trim(),heads:[['Item','Shelf','Left','Need']]}),
  Notes:pg('Notes',[F('Line 1'),F('Line 2'),F('Line 5')]), Rooms:pg('Rooms',[F('Day','Monday',0,['Monday','Friday']),F('Time'),F('People'),F('Name'),F('Message'),B('Book')]),
  Lucky:pg('Lucky',[F('Food','Duck'),F('Meals')]), Shop:pg('Shop',[F('Highest price'),F('Size')])});
const turn=async(w,...answers)=>{ const n=w.asked.length, a=w.acts.length; w.run(answers); await w.agent.said(false); return { q:w.asked.slice(n), acts:w.acts.slice(a) }; };
// A right answer goes through at once and changes just what it says.
const fine=(name,page,answer,acts)=>test(name,async()=>{ const w=await site(P(),page), r=await turn(w,answer); assert.deepEqual(r.acts,acts); assert.equal(r.q.length,1); });
fine('a correction that the list has already','Rooms',{heard:'Seven people on Friday, sorry, eight people.',wish:'have 8 people on Friday',steps:[{on:'Rooms',choose:'Friday',from:'Day'},{on:'Rooms',write:'8',into:'People'}]},['Day=Friday','People=8']);
fine('a line that was corrected','Notes',{heard:'Milk in line one, no, in line two.',wish:'write milk into line 2',steps:[{on:'Notes',write:'milk',into:'Line 2'}]},['Line 2=milk']);
fine('no one else is nobody','Notes',{heard:'Line one: ask Ana, no one else.',wish:'write ask Ana',steps:[{on:'Notes',write:'Ask Ana',into:'Line 1'}]},['Line 1=Ask Ana']);
fine('words to somebody in the room after a no','Rooms',{heard:'Seven people. No, wait, Leo, I am coming!',not_meant:'Leo, I am coming!',wish:'have 7 people',steps:[{on:'Rooms',write:'7',into:'People'}]},['People=7']);
fine('the lowest line says where','Notes',{heard:'Write nine into the lowest line.',wish:'write 9 into line 5',steps:[{on:'Notes',write:'9',into:'Line 5'}]},['Line 5=9']);
fine('the youngest is no value','Lucky',{heard:'The youngest gets two meals.',wish:'have 2 meals',steps:[{on:'Lucky',write:'2',into:'Meals'}]},['Meals=2']);
fine('one size is a name','Shop',{heard:'One size.',wish:'set the size to one size',steps:[{on:'Shop',write:'One size',into:'Size'}]},['Size=One size']);
fine('a question to Leo','Rooms',{heard:'Leo, are we late?',not_meant:'Leo, are we late?',wish:'nothing'},[]);
test('a number that was said stays, also when it stands beside the row',async()=>{ const w=await site(P(),'Stock'); await turn(w,{heard:'Twelve tapes.',wish:'x',steps:[{on:'Stock',write:'12',into:'Tape, need'}]});
  assert.deepEqual((await turn(w,{heard:'And seventeen staplers, too.',wish:'have 17 staplers',steps:[{on:'Stock',write:'17',into:'Staplers, need'}]})).acts,['Staplers, need=17']); });
test('only “the same” takes what was done before',async()=>{ const w=await site(P(),'Stock'); await turn(w,{heard:'Twelve tapes.',wish:'x',steps:[{on:'Stock',write:'12',into:'Tape, need'}]}); const a={heard:'Staplers, as many as are there, too.',wish:'have 17 staplers',steps:[{on:'Stock',write:'17',into:'Staplers, need'}]};
  assert.deepEqual((await turn(w,a,a)).acts,['Staplers, need=17']); });
test('a field that is only part of a name is not filled',async()=>{ const w=await site(P(),'Rooms'), a={heard:'Ana, for the message to the office.',wish:'set the name to Ana for the message to the office',steps:[{on:'Rooms',write:'Ana',into:'Name'}]}; assert.deepEqual((await turn(w,a,a)).acts,['Name=Ana']); });
test('questions without an English question mark',async()=>{ for (const heard of ['Lucky\u5403\u4ec0\u4e48\uff1f','Dime el d\u00eda.','Hugo\u2019s number, please.','Give me the price of the mugs.']) { const w=await site(P(),'Notes'), { q }=await turn(w,{heard,wish:'know it',tell:true},{found:'x',answer:'x'}); assert.doesNotMatch(q[1]?.instructions??'',/has not asked a question/,heard); } });
const table=(head,...rows)=>sortedOf([{head,rows}]);
test('thousands are sorted as thousands, what can be read in two ways not at all',()=>{ assert.match(table(['Item','Price'],['Desk','1,200'],['Pen','2'],['Lamp','85']),/Pen 2, Lamp 85, Desk 1,200/); assert.equal(table(['Item','Price'],['Desk','1.200'],['Pen','2'],['Lamp','85']),''); });
test('running times and two currencies are not sorted',()=>{ assert.equal(table(['Run','Time'],['A','24:10'],['B','19:40'],['C','31:05']),''); assert.equal(table(['Item','Price'],['A','$90'],['B','\u20ac85'],['C','\u00a380']),''); assert.equal(table(['Room','Time'],['A','1:30'],['B','9:00'],['C','11:00']),''); });
test('a total is no row, and a rank is no name',()=>{ assert.doesNotMatch(table(['Item','Left'],['A','3'],['B','4'],['C','9'],['Total','16']),/Total/); assert.match(table(['Rank','Name','Points'],['1','Mia','80'],['2','Leo','75'],['3','Ana','40']),/Ana 40, Leo 75, Mia 80/); });
test('rows without a value are named, and tables with the same columns told apart',()=>{ assert.match(table(['Item','Left'],['A','3'],['B',''],['C','9']),/A 3, C 9\. Nothing stands there for B\./); const t={head:['Room','Time'],rows:[['A','9:00 am'],['B','10:00 am'],['C','11:00 am']]}; assert.match(sortedOf([t,t]),/Table 1: By Time[^]*Table 2: By Time/); });
}
