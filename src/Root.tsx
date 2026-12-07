import React from 'react';
import {CalculateMetadataFunction, Composition, Folder} from 'remotion';
import {CANVAS, findLessonVoice, Lesson, LessonDef, LessonPlaylist, lessonFrames, LessonVoice, sec} from './sketch';
import {agentHarnessSeries} from './series/agent-harness';
import {Showcase} from './showcase/Showcase';

type EpisodeProps = {voice?: LessonVoice};

/*
 * Lessons contain React components, which can't travel through Remotion's
 * JSON-serialised input props, so each lesson is bound into its own component.
 * Only the (serialisable) voice info is passed as a prop.
 */
const bind = (lesson: LessonDef, teleprompter = false): React.FC<EpisodeProps> => {
  const C: React.FC<EpisodeProps> = ({voice}) => <Lesson lesson={lesson} voice={voice} teleprompter={teleprompter} />;
  C.displayName = lesson.id;
  return C;
};

/** Picks up recordings from public/voice/<lessonId>/ and sizes the video to fit them. */
const withVoice =
  (lesson: LessonDef): CalculateMetadataFunction<EpisodeProps> =>
  async () => {
    const voice = await findLessonVoice(lesson);
    return {durationInFrames: lessonFrames(lesson, voice, CANVAS.fps), props: {voice}};
  };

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
      {agentHarnessSeries.map((l) => (
        <React.Fragment key={l.id}>
          <Composition
            id={l.id}
            component={bind(l)}
            durationInFrames={lessonFrames(l)}
            defaultProps={{} as EpisodeProps}
            calculateMetadata={withVoice(l)}
            {...CANVAS}
          />
          <Composition
            id={`${l.id}-Teleprompter`}
            component={bind(l, true)}
            durationInFrames={lessonFrames(l)}
            defaultProps={{} as EpisodeProps}
            calculateMetadata={withVoice(l)}
            {...CANVAS}
          />
        </React.Fragment>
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
