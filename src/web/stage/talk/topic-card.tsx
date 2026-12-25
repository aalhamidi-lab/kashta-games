import type { Topic } from "#game/index.ts";
import { Photo } from "#web/stage/talk/photo.tsx";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";
import { Scripture } from "#web/ui/scripture.tsx";

import stage from "#web/stage/stage.module.css";
import styles from "#web/stage/talk/talk-stage.module.css";

export const TopicCard = ({ topic, lead }: { topic: Topic; lead: string | null }) => {
  const { people } = useView();
  if (topic.kind === "image") {
    return (
      <div className={stage.card}>
        <Photo key={topic.image} id={topic.image} />
      </div>
    );
  }
  if (topic.kind === "text") {
    return (
      <div className={stage.card}>
        {lead !== null && <p className={styles.lead}>{lead}</p>}
        <p className={styles.topic}>
          <Scripture text={topic.text} />
        </p>
      </div>
    );
  }
  if (topic.kind === "why") {
    return (
      <div className={stage.card}>
        <p className={styles.lead}>{topic.text}</p>
        <p className={styles.topic}>{topic.choice ?? "وش بتسوي، وليش؟"}</p>
        {topic.choice !== null && <p className={styles.ask}>ليش؟</p>}
      </div>
    );
  }
  const friend = people.find(({ id }) => id === topic.person);
  return friend === undefined ? null : (
    <div className={stage.card}>
      <div className={styles.friend}>
        <p>قل كلمة طيبة في</p>
        <Face face={friend.face} size={92} />
        <strong className={styles.friendName}>{friend.name}</strong>
      </div>
    </div>
  );
};
