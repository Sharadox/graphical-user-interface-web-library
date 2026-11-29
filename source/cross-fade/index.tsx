import { classNames } from "@sharadox/web-library/class-name";
import type { CrossFadeProperties } from "@sharadox/graphical-user-interface-web-library/cross-fade/type";
import styles from "./index.module.scss";

/**
 * Changes content smoothly: every content lies in the same place (so the size never jumps), and when the shown one
 * changes, the old one fades out, then the new one fades in. Only the shown one is seen and heard.
 *
 * @example
 * <CrossFade shown={copied ? "copied" : "copy"} items={{ copy: <><Icon name="copy" />Copy</>, copied: <Icon name="check" /> }} />
 */
export function CrossFade({ shown, items, className }: CrossFadeProperties) {
  return (
    <span className={classNames(styles.crossFade, className)}>
      {Object.entries(items).map(([key, content]) => (
        <span key={key} className={styles.item} {...(key === shown ? { "data-shown": "" } : { "aria-hidden": true })}>
          {content}
        </span>
      ))}
    </span>
  );
}
