import React from 'react';
import {
  HandText,
  HandTitle,
  Highlighter,
  IconName,
  LessonDef,
  measureText,
  Point,
  SceneDef,
  SketchArrow,
  SketchBox,
  SketchCircleMark,
  SketchCross,
  SketchEllipse,
  SketchIcon,
  SketchRect,
  timeline,
  writeTime,
} from '../../sketch';
import {Heading, headingTime, SERIES, TitleCard, titleCardDur, UpNext} from './common';

const NUM = '01';
const TITLE = 'What is an Agent Harness?';
const SUB = 'the machinery that turns a language model into an agent';

const title: SceneDef = (() => {
  const T = timeline(0.3);
  T.say('What actually turns a language model into an agent?');
  T.then(titleCardDur(NUM, TITLE, SUB) - 3.1);
  T.sync();
  T.say("The answer is the harness. Let's take one apart.");
  return {
    id: 'title',
    dur: T.end(1.2),
    narration: T.cues(),
    Component: () => <TitleCard num={NUM} title={TITLE} subtitle={SUB} />,
  };
})();

/* --- A model on its own ------------------------------------------------- */
const modelAlone: SceneDef = (() => {
  const H = 'A model on its own';
  const T = timeline();
  T.say("Let's start with a language model on its own.");
  const tHead = T.then(headingTime(H));
  T.sync();
  T.say('You give it some text, like: fix my failing test.');
  const tIn = T.then(0.6);
  const tInText = T.write('"Fix my failing test"', 26);
  T.sync();
  T.say('It predicts the most likely next words, and gives you text back.');
  const tBox = T.then(1.5);
  const tOut = T.then(0.6);
  const tOutText = T.write('"Sure! Try checking..."', 26);
  T.sync();
  T.say("That's all it does.");
  T.sync(0.3);
  const misses = ["can't read your files", "can't run any code", "can't remember yesterday", "can't check its own work"];
  const spoken = ["It can't read your files.", "It can't run any code.", "It can't remember yesterday.", "And it can't check its own work."];
  const tMiss = misses.map((m, i) => {
    T.say(spoken[i]);
    const at = T.write(m, 24, 0.25);
    T.sync();
    return at;
  });
  const LAST = 'It can only **describe** what it would do.';
  T.say('It can only describe what it would do. It never actually does it.');
  const tLast = T.write(LAST, 22);
  T.sync();
  const Component: React.FC = () => (
    <>
      <Heading text={H} at={tHead} />
      <HandText text="text in" x={440} y={340} align="center" size={34} color="dim" at={tIn} />
      <SketchArrow from={[260, 395]} to={[640, 395]} at={tIn} dur={0.5} />
      <HandText text={'"Fix my failing test"'} x={440} y={430} align="center" size={36} color="pink" at={tInText} speed={26} />
      <SketchBox x={680} y={300} w={560} h={190} label="LLM" labelSize={68} sub="predicts the next token" at={tBox} color="violet" labelColor="violet" tint />
      <HandText text="text out" x={1470} y={340} align="center" size={34} color="dim" at={tOut} />
      <SketchArrow from={[1280, 395]} to={[1660, 395]} at={tOut} dur={0.5} />
      <HandText text={'"Sure! Try checking..."'} x={1470} y={430} align="center" size={36} color="blue" at={tOutText} speed={26} />
      {misses.map((m, i) => {
        const x = i % 2 === 0 ? 330 : 1020;
        const y = 610 + Math.floor(i / 2) * 105;
        return (
          <React.Fragment key={m}>
            <SketchCross x={x} y={y + 12} size={32} color="red" at={tMiss[i]} dur={0.3} />
            <HandText text={m} x={x + 60} y={y} size={44} at={tMiss[i] + 0.2} speed={24} />
          </React.Fragment>
        );
      })}
      <Highlighter
        x={960 - measureText(LAST, 52) / 2 + measureText('It can only ', 52) - 6}
        y={880 + 52 * 0.8}
        w={measureText('describe', 52) + 12}
        thickness={26}
        color="redBg"
        at={tLast + writeTime(LAST) + 0.1}
      />
      <HandText text={LAST} x={960} y={880} align="center" size={52} accent="red" at={tLast} />
    </>
  );
  return {id: 'model-alone', dur: T.end(1.5), narration: T.cues(), Component};
})();

/* --- Model + Harness = Agent ------------------------------------------- */
const equation: SceneDef = (() => {
  const H = 'Add a harness, get an agent';
  const T = timeline();
  T.say('So we wrap it in something.');
  const tHead = T.then(headingTime(H));
  T.sync();
  T.say('Take the model: the brain.');
  const tModel = T.then(1.4);
  T.sync();
  T.say('Add a harness: the body around it.');
  const tPlus = T.then(0.3);
  const tHarness = T.then(1.4);
  T.sync();
  T.say('And you get an agent: something that actually gets things done.');
  const tEq = T.then(0.3);
  const tAgent = T.then(1.6);
  T.sync();
  const L1 = 'The harness is all the software **around** the model.';
  const L2 = 'It runs the loop, hands it tools, feeds it context, and keeps it safe.';
  T.say('The harness is all the software around the model.');
  const t1 = T.write(L1);
  T.sync();
  T.say('It runs the loop, hands the model its tools, feeds it the right context, and keeps everything safe.');
  const t2 = T.write(L2, 24);
  const tMark = T.then(0.8);
  T.sync();
  const Component: React.FC = () => (
    <>
      <Heading text={H} at={tHead} />
      <SketchBox x={170} y={340} w={400} h={200} label="Model" labelSize={64} sub="the brain" at={tModel} color="violet" tint />
      <HandTitle text="+" x={655} y={440} align="center" valign="middle" size={110} at={tPlus} speed={6} />
      <SketchBox x={740} y={340} w={420} h={200} label="Harness" labelSize={64} sub="the body" at={tHarness} color="blue" tint />
      <HandTitle text="=" x={1245} y={440} align="center" valign="middle" size={110} at={tEq} speed={6} />
      <SketchBox x={1330} y={340} w={420} h={200} label="Agent" labelSize={68} sub="gets things done" at={tAgent} color="green" tint width={4.5} />
      <HandText text={L1} x={960} y={700} align="center" size={54} accent="blue" at={t1} />
      <HandText text={L2} x={960} y={795} align="center" size={42} color="slate" at={t2} speed={24} />
      <SketchCircleMark cx={950} cy={440} w={520} h={270} at={tMark} color="red" width={3.5} />
    </>
  );
  return {id: 'equation', dur: T.end(1.5), narration: T.cues(), Component};
})();

/* --- Anatomy map -------------------------------------------------------- */
type Part = {label: string; sub: string; icon: IconName; side: 'L' | 'R'; row: number; color: string; line: string};
const PARTS: Part[] = [
  {label: 'Interface', sub: 'CLI · IDE · API', icon: 'chat', side: 'L', row: 0, color: 'teal', line: 'An interface, where you talk to it: a terminal, an editor, or an API.'},
  {label: 'Agent loop', sub: 'think → act → observe', icon: 'gear', side: 'L', row: 1, color: 'violet', line: 'The agent loop, which keeps cycling: think, act, observe.'},
  {label: 'Memory', sub: 'notes that persist', icon: 'book', side: 'L', row: 2, color: 'green', line: 'Memory: notes and files that survive between sessions.'},
  {label: 'Context', sub: 'what the model sees', icon: 'file', side: 'R', row: 0, color: 'blue', line: 'Context: everything the model gets to see on each call.'},
  {label: 'Tools', sub: 'read · edit · run', icon: 'terminal', side: 'R', row: 1, color: 'orange', line: 'Tools, so it can read files, edit them, and run commands.'},
  {label: 'Permissions', sub: 'allow · ask · deny', icon: 'shield', side: 'R', row: 2, color: 'red', line: 'And permissions, which decide what it can do on its own, and what needs your OK.'},
];

const C: Point = [960, 590];
const RX = 165;
const RY = 100;
const toEllipse = (p: Point, gap = 14): Point => {
  const dx = p[0] - C[0];
  const dy = p[1] - C[1];
  const k = 1 / Math.sqrt((dx / RX) ** 2 + (dy / RY) ** 2);
  const len = Math.hypot(dx, dy);
  return [C[0] + dx * k + (dx / len) * gap, C[1] + dy * k + (dy / len) * gap];
};

const anatomy: SceneDef = (() => {
  const H = 'Anatomy of a harness';
  const T = timeline();
  T.say("So what's inside a harness? Let's draw it.");
  const tHead = T.then(headingTime(H));
  const tBound = T.then(1.0);
  T.sync();
  T.say('In the middle sits the model.');
  const tModel = T.then(1.4);
  T.sync();
  T.say('Around it, six parts.');
  T.sync();
  const tParts = PARTS.map((p) => {
    T.say(p.line);
    const at = T.then(0.7 + writeTime(p.label, 24) + writeTime(p.sub, 30) * 0.6, 0.25);
    T.sync();
    return at;
  });
  const Component: React.FC = () => (
    <>
      <Heading text={H} at={tHead} />
      <SketchRect x={140} y={225} w={1640} h={740} radius={40} at={tBound} dur={1} color="dim" width={2.5} roughness={1.6} />
      <HandText text="the harness" x={180} y={236} size={38} font="note" color="blue" at={tBound + 0.8} />
      <SketchEllipse cx={C[0]} cy={C[1]} w={RX * 2} h={RY * 2} at={tModel} color="violet" fill="violetBg" width={4} />
      <HandTitle text="Model" x={C[0]} y={C[1] - 14} align="center" valign="middle" size={62} color="violet" at={tModel + 0.6} />
      <HandText text="(the LLM)" x={C[0]} y={C[1] + 42} align="center" valign="middle" size={30} color="dim" at={tModel + 1} />
      {PARTS.map((p, i) => {
        const y = 290 + p.row * 225;
        const bx = p.side === 'L' ? 330 : 1250;
        const w = 340;
        const h = 130;
        const ix = p.side === 'L' ? 235 : 1685;
        const anchor: Point = [p.side === 'L' ? bx + w + 10 : bx - 10, y + h / 2];
        return (
          <React.Fragment key={p.label}>
            <SketchArrow from={anchor} to={toEllipse(anchor)} both head={16} at={tParts[i]} dur={0.35} color="dim" width={2.5} />
            <SketchIcon name={p.icon} x={ix} y={y + h / 2} size={80} at={tParts[i] + 0.2} dur={0.6} color={p.color} />
            <SketchBox x={bx} y={y} w={w} h={h} label={p.label} sub={p.sub} labelSize={44} at={tParts[i] + 0.2} color={p.color} labelColor={p.color} tint />
          </React.Fragment>
        );
      })}
    </>
  );
  return {id: 'anatomy', dur: T.end(2), narration: T.cues(), Component};
})();

/* --- Use cases ---------------------------------------------------------- */
const USES: {icon: IconName; label: string; sub: string; color: string; line: string}[] = [
  {icon: 'terminal', label: 'Coding', sub: 'read the repo, edit code, run the tests', color: 'violet', line: 'Coding: reading a repo, editing code, and running the tests.'},
  {icon: 'search', label: 'Research', sub: 'search, read, cross-check, write it up', color: 'blue', line: 'Research: searching, reading, cross-checking, and writing it up.'},
  {icon: 'gear', label: 'Ops', sub: 'triage alerts, run the playbook', color: 'green', line: 'Operations: triaging alerts and running the playbook.'},
  {icon: 'chat', label: 'Support', sub: 'look up the order, issue the refund', color: 'pink', line: 'Support: looking up an order and issuing the refund.'},
  {icon: 'database', label: 'Data', sub: 'query, chart, explain the numbers', color: 'orange', line: 'And data: querying, charting, and explaining the numbers.'},
];

const useCases: SceneDef = (() => {
  const H = 'What are agents used for?';
  const T = timeline();
  T.say('So what are agents actually used for?');
  const tHead = T.then(headingTime(H));
  T.sync();
  const tUse = USES.map((u) => {
    T.say(u.line);
    const at = T.then(0.9 + writeTime(u.label, 24) + writeTime(u.sub, 34), 0.1);
    T.sync();
    return at;
  });
  const L1 = 'Same kind of model. **Different harness**, different product.';
  const L2 = 'the tools, prompts, permissions and interface make the difference';
  T.say("Underneath, it's often the same kind of model.");
  const t1 = T.write(L1);
  T.sync();
  T.say('The tools, the prompts, the permissions and the interface: the harness is what makes each product different.');
  const t2 = T.write(L2, 30);
  T.sync();
  const Component: React.FC = () => (
    <>
      <Heading text={H} at={tHead} />
      {USES.map((u, i) => {
        const cx = 260 + i * 350;
        return (
          <React.Fragment key={u.label}>
            <SketchEllipse cx={cx} cy={350} w={180} h={180} at={tUse[i]} dur={0.5} color={u.color} fill={`${u.color}Bg`} fillStyle="solid" width={2.5} doublePass={false} />
            <SketchIcon name={u.icon} x={cx} y={350} size={100} at={tUse[i] + 0.2} dur={0.7} color={u.color} />
            <HandText text={u.label} x={cx} y={460} align="center" size={48} color={u.color} at={tUse[i] + 0.8} speed={24} />
            <HandText text={u.sub} x={cx} y={515} width={320} align="center" size={32} color="slate" at={tUse[i] + 0.8 + writeTime(u.label, 24)} speed={34} />
          </React.Fragment>
        );
      })}
      <HandText text={L1} x={960} y={760} align="center" size={54} at={t1} accent="blue" />
      <HandText text={L2} x={960} y={850} align="center" size={38} color="slate" at={t2} speed={30} />
    </>
  );
  return {id: 'use-cases', dur: T.end(1.5), narration: T.cues(), Component};
})();

/* --- Takeaway ----------------------------------------------------------- */
const takeaway: SceneDef = (() => {
  const H = 'The one-line version';
  const T = timeline();
  T.say('So, the one-line version.');
  const tHead = T.then(headingTime(H));
  T.sync();
  const BIG = 'Model **thinks**.  Harness **acts**.';
  T.say('The model thinks. The harness acts.');
  const tBig = T.write(BIG, 14, 0.4);
  T.sync();
  const L = 'Wire them together in a loop and you get an **agent**.';
  T.say('Wire them together in a loop, and you get an agent.');
  const tL = T.write(L);
  T.sync();
  T.say('Think. Act. Observe. And repeat.');
  const tLoop = T.then(3.2);
  T.sync();
  T.say("Next time, we'll zoom into that loop. See you there.");
  const tNext = T.then(1.2);
  T.sync();
  const STEPS: {icon: IconName; label: string; color: string; x: number}[] = [
    {icon: 'chip', label: 'think', color: 'violet', x: 560},
    {icon: 'terminal', label: 'act', color: 'orange', x: 960},
    {icon: 'search', label: 'observe', color: 'teal', x: 1360},
  ];
  const Component: React.FC = () => (
    <>
      <Heading text={H} at={tHead} />
      <HandTitle text={BIG} x={960} y={250} align="center" size={110} accent="blue" at={tBig} speed={14} />
      <HandText text={L} x={960} y={420} align="center" size={50} accent="green" at={tL} />
      {STEPS.map((s, i) => (
        <React.Fragment key={s.label}>
          <SketchIcon name={s.icon} x={s.x} y={640} size={110} color={s.color} at={tLoop + i * 0.8} dur={0.6} />
          <HandText text={s.label} x={s.x} y={720} align="center" size={40} color={s.color} at={tLoop + i * 0.8 + 0.4} />
          {i < 2 ? <SketchArrow from={[s.x + 90, 640]} to={[s.x + 310, 640]} at={tLoop + i * 0.8 + 0.5} dur={0.3} color="dim" /> : null}
        </React.Fragment>
      ))}
      <SketchArrow from={[1360, 790]} to={[560, 790]} bend={-0.12} at={tLoop + 2.4} dur={0.7} color="blue" />
      <HandText text="repeat" x={960} y={880} align="center" size={36} font="note" color="blue" at={tLoop + 2.9} />
      <UpNext text="Ep 2 · The Agent Loop" at={tNext} />
    </>
  );
  return {id: 'takeaway', dur: T.end(2.5, 0), narration: T.cues(), Component, exit: false};
})();

export const ep1: LessonDef = {
  id: 'Ep1-WhatIsAHarness',
  tag: `${SERIES}  ·  Ep 1`,
  scenes: [title, modelAlone, equation, anatomy, useCases, takeaway],
};
