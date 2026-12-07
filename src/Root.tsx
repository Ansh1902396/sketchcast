import React from 'react';
import {Composition, Folder} from 'remotion';
import {CANVAS, Lesson, LessonDef, LessonPlaylist, lessonFrames, sec} from './sketch';
import {agentHarnessSeries} from './series/agent-harness';
import {Showcase} from './showcase/Showcase';

/*
 * Lessons contain React components, which can't travel through Remotion's
 * JSON-serialised input props. So each lesson is bound into its own component.
 */
const bind = (lesson: LessonDef): React.FC => {
  const C: React.FC = () => <Lesson lesson={lesson} />;
  C.displayName = lesson.id;
  return C;
};

const episodes = agentHarnessSeries.map((l) => ({l, C: bind(l)}));
const scenes = agentHarnessSeries.flatMap((l) =>
  l.scenes.map((s) => {
    const solo: LessonDef = {...l, id: `${l.id}-${s.id}`, scenes: [s]};
    return {id: solo.id, frames: sec(s.dur), C: bind(solo)};
  }),
);
const FullSeries: React.FC = () => <LessonPlaylist lessons={agentHarnessSeries} />;

export const RemotionRoot: React.FC = () => (
  <>
    <Folder name="AgentHarness">
      {episodes.map(({l, C}) => (
        <Composition key={l.id} id={l.id} component={C} durationInFrames={lessonFrames(l)} {...CANVAS} />
      ))}
      <Composition
        id="AgentHarness-FullSeries"
        component={FullSeries}
        durationInFrames={agentHarnessSeries.reduce((a, l) => a + lessonFrames(l), 0)}
        {...CANVAS}
      />
    </Folder>
    <Folder name="Scenes">
      {scenes.map(({id, frames, C}) => (
        <Composition key={id} id={id} component={C} durationInFrames={frames} {...CANVAS} />
      ))}
    </Folder>
    <Composition id="Showcase" component={Showcase} durationInFrames={CANVAS.fps * 10} {...CANVAS} />
  </>
);
