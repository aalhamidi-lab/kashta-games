import type { Topic } from "#game/index.ts";
import { KIND_EXTRA } from "#web/copy/levels.ts";
import { Photo } from "#web/stage/talk/photo.tsx";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/tv/tv-talk.module.css";

export const TvTopic = ({ topic, lead }: { topic: Topic; lead: string | null }) => {
  const { people, settings } = useView();
  if (topic.kind === "image") {
    return (
      <div className={styles.picture}>
        <Photo key={topic.image} id={topic.image} />
      </div>
    );
  }
  if (topic.kind === "text") {
    return (
      <div className={styles.topic}>
        {lead !== null && <p className={styles.lead}>{lead}</p>}
        <p>
          <Scripture text={topic.text} />
        </p>
      </div>
    );
  }
  if (topic.kind === "why") {
    return (
      <div className={styles.topic}>
        <p className={styles.lead}>{topic.text}</p>
        <p>{topic.choice ?? "وش بتسوي، وليش؟"}</p>
        {topic.choice !== null && <p className={styles.ask}>ليش؟</p>}
      </div>
    );
  }
  const extra = settings.level === null ? null : KIND_EXTRA[settings.level];
  const friend = people.find(({ id }) => id === topic.person);
  return friend === undefined ? null : (
    <div className={styles.friend}>
      <p>قل كلمة طيبة في</p>
      <Face face={friend.face} />
      <strong className={styles.name}>{friend.name}</strong>
      {extra !== null && <p>{extra}</p>}
    </div>
  );
};
