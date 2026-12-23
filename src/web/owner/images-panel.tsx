import { arabicNumber } from "#web/copy/arabic.ts";
import { useImages } from "#web/owner/use-images.ts";
import type { Change } from "#web/owner/use-owner.ts";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/owner/owner.module.css";

interface ImagesPanelProps {
  images: string[];
  change: Change;
}

export const ImagesPanel = ({ images, change }: ImagesPanelProps) => {
  const { progress, choose, remove } = useImages(change);
  return (
    <section className={styles.panel}>
      <p>صور «اسحب وسولف»: تطلع للاعب صورة ويتكلم عنها. نصغّرها ونشيل منها الموقع قبل ما تنرفع.</p>
      <label className={styles.upload}>
        <Icon name="plus" />
        {progress === null ? "ضيف صور" : `نرفع ${arabicNumber(progress.done + 1)} من ${arabicNumber(progress.total)}…`}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={progress !== null}
          onChange={choose}
        />
      </label>
      <p role="status" className={styles.count}>
        {images.length === 0 ? "ما فيه صور" : `العدد: ${arabicNumber(images.length)}`}
      </p>
      <ul className={styles.images}>
        {images.map((id, place) => (
          <li key={id}>
            <img src={`/api/images/${id}`} alt={`صورة ${arabicNumber(place + 1)}`} loading="lazy" />
            <ConfirmButton size="small" question="أكيد؟" onConfirm={() => remove(id)}>
              احذف
            </ConfirmButton>
          </li>
        ))}
      </ul>
    </section>
  );
};
