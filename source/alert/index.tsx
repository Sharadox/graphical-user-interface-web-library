"use client";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { colorIcon, colorRole } from "@sharadox/graphical-user-interface-web-library/color-icon";
import type { AlertProperties } from "@sharadox/graphical-user-interface-web-library/alert/type";
import styles from "./index.module.scss";

/**
 * A message in the page itself (not floating, unlike a notification): an outlined index box by default, in any color
 * of the interface; the role colors show their icon at the text's size (`success`, `information` and `error` the icons
 * of their names, `warn` a warning). Warn and error are alerts (read out at once), every other color a status
 * (polite). An optional title over its text, actions after it (under it when there isn't room for both), and a close
 * button at the top end (transparent, in the alert's color) when it can close. As a `banner` it spans its container,
 * with square corners.
 *
 * It builds on Box: every base property works and wins over its defaults. Its parts, `contentBox` (its text and
 * actions, wrapping), `body`, `actionsBox` and `closeButton`, take the alert's color (on a filled alert, the text on its
 * fill), color style, corner, line, size and glass, then their own.
 *
 * @example
 * <Alert color="error" title="Couldn't Save" actions={<Button>Try Again</Button>} onClose={hide} closeLabel="Dismiss">
 *   The connection dropped.
 * </Alert>
 */
export function Alert(properties: AlertProperties) {
  const {
    title,
    actions,
    onClose,
    closeLabel,
    banner = false,
    contentBox,
    body,
    actionsBox,
    closeButton,
    children,
    className,
    ...base
  } = properties;
  const color = typeof base.color === "string" ? base.color : undefined;
  const icon = colorIcon(color);
  const contentPart = insidePartProperties(base, contentBox);
  const bodyBox = insidePartProperties(base, body);
  const actionsPart = insidePartProperties(base, actionsBox);
  return (
    <Box
      variant="outlined"
      color="index"
      size="medium"
      padding={8}
      gap={8}
      justify="start"
      textAlign="start"
      {...(banner && { corner: "square" })}
      {...defined(base)}
      role={colorRole(color)}
      {...(banner && { "data-banner": "" })}
      className={classNames(styles.alert, banner && styles.banner, className)}
    >
      {icon && (
        <span data-alert-icon="" className={styles.icon}>
          <Icon name={icon} />
        </span>
      )}
      <Box
        justify="start"
        textAlign="start"
        gap={8}
        wrap="wrap"
        {...contentPart}
        data-alert-content=""
        className={classNames(styles.content, contentPart.className)}
      >
        <Box
          direction="top-to-bottom"
          align="start"
          textAlign="start"
          gap={4}
          {...bodyBox}
          data-alert-body=""
          className={classNames(styles.body, bodyBox.className)}
        >
          {title !== undefined && (
            <p className={styles.title} data-alert-title="">
              {title}
            </p>
          )}
          {children !== undefined && <div className={styles.text}>{children}</div>}
        </Box>
        {actions !== undefined && (
          <Box
            gap={8}
            wrap="wrap"
            {...actionsPart}
            data-alert-actions=""
            className={classNames(styles.actions, actionsPart.className)}
          >
            {actions}
          </Box>
        )}
      </Box>
      {onClose && (
        <Button
          square
          icon="close"
          variant="transparent"
          color="inherit"
          {...ownProperties(insidePartProperties(base, closeButton), {
            "aria-label": closeLabel,
            onClick: onClose,
          })}
        />
      )}
    </Box>
  );
}
