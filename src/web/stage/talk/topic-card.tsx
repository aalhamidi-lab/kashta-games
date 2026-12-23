import type { Topic } from "#game/index.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";
import { Scripture } from "#web/ui/scripture.tsx";

import stage from "#web/stage/stage.module.css";
import styles from "#web/stage/talk/talk-stage.module.css";

export const TopicCard = ({ topic }: { topic: Topic }) => {
  const { people } = useView();
  if (topic.kind === "image") {
    return (
      <div className={stage.card}>
        <img className={styles.photo} src={`/api/images/${topic.image}`} alt="الصورة اللي يتكلم عنها اللاعب" />
      </div>
    );
  }
  if (topic.kind === "text") {
    return (
      <div className={stage.card}>
        <p className={styles.topic}>
          <Scripture text={topic.text} />
        </p>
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
