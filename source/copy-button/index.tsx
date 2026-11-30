"use client";
import { useEffect, useState } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { CrossFade } from "@sharadox/graphical-user-interface-web-library/cross-fade";
import type { CopyButtonProperties } from "@sharadox/graphical-user-interface-web-library/copy-button/type";
import styles from "./index.module.scss";

/**
 * Copies a value to the clipboard (a key, a set of recovery codes): its words give way to a check for two seconds, in
 * the same place, so its size never changes, and screen readers hear `copiedLabel`. With `square`, only its icon shows
 * (its words stay its name), at the size's square. It builds on its button (and so
 * on Box): every button property works and wins over its defaults (a medium, outlined index button); a passed
 * `onClick` runs before it copies, and stops it by calling `event.preventDefault()`.
 *
 * @example
 * <CopyButton value={secret} label="Copy" copiedLabel="Copied." />
 */
export function CopyButton({ value, label, copiedLabel, onCopied, ...base }: CopyButtonProperties) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <Button
      variant="outlined"
      color="index"
      size="medium"
      {...ownProperties(base, {
        "aria-label": label,
        onClick: async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          onCopied?.();
        },
      })}
    >
      <CrossFade
        shown={copied ? "copied" : "copy"}
        items={{
          copy: (
            <>
              <Icon name="copy" />
              {/* Square: its icon alone, its words its name. */}
              {!base.square && label}
            </>
          ),
          copied: <Icon name="check" />,
        }}
      />
      <span role="status" className={styles.status}>
        {copied ? copiedLabel : ""}
      </span>
    </Button>
  );
}
