import { useState } from "react";

import styles from "#web/stage/talk/talk-stage.module.css";

export const Photo = ({ id }: { id: string }) => {
  const [isLost, setIsLost] = useState(false);
  return isLost ? (
    <p className={styles.topic}>الصورة ما وصلت، اختاروا غيرها</p>
  ) : (
    <img
      className={styles.photo}
      src={`/api/images/${id}`}
      alt="الصورة اللي يتكلم عنها اللاعب"
      onError={() => setIsLost(true)}
    />
  );
};
