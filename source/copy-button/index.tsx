"use client";
import { useEffect, useState } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { CrossFade } from "@sharadox/graphical-user-interface-web-library/cross-fade";
import type { CopyButtonProperties } from "@sharadox/graphical-user-interface-web-library/copy-button/type";
import styles from "./index.module.scss";

/**
 * Copies a value to the clipboard (a key, a set of recovery codes): its words give way to a check for two seconds, in
 * the same place, so its size never changes, and screen readers hear `copiedLabel`. An outlined index button by
 * default, with every look, state and section of a button.
 *
 * @example
 * <CopyButton value={secret} label="Copy" copiedLabel="Copied." />
 */
export function CopyButton({ value, label, copiedLabel, onCopied, ...look }: CopyButtonProperties) {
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
      {...look}
      aria-label={label}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        onCopied?.();
      }}
    >
      <CrossFade
        shown={copied ? "copied" : "copy"}
        items={{
          copy: (
            <>
              <Icon name="copy" />
              {label}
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
