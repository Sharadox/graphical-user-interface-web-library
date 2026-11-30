import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { responsiveAttributes } from "@sharadox/graphical-user-interface-web-library/responsive";
import { SkeletonValue } from "@sharadox/graphical-user-interface-web-library/skeleton-value";
import type { DescriptionListProperties } from "@sharadox/graphical-user-interface-web-library/description-list/type";
import styles from "./index.module.scss";

/**
 * Read-only data as rows of a label and its value (a profile's name, email, identifier), in a `dl`: each row a `div`
 * holding its `dt` and `dd`, and an optional action (a copy or an edit button) centered on the row's height.
 * `horizontal` (the default) puts each label beside its value, the labels in one column; `vertical` puts it above; per
 * breakpoint too. A value still on its way shows a skeleton the size of the value (`loading`), so the labels and
 * buttons show at once.
 *
 * It builds on Box: every base property works and wins over its defaults (a plain index medium `dl`, its rows 4
 * apart). Its parts, `row`, `labelBox`, `valueBox` and `actionBox`, take the list's color (on a filled list, the text
 * on its fill), color style, corner, line, size and glass, then their own.
 *
 * @example
 * <DescriptionList
 *   items={[
 *     { id: "name", label: "Name", value: account.name },
 *     { id: "id", label: "Identifier", value: account.id, action: <CopyButton value={account.id} label="Copy" copiedLabel="Copied." /> },
 *   ]}
 * />
 */
export function DescriptionList({
  items,
  orientation = "horizontal",
  loadingLabel,
  row,
  labelBox,
  valueBox,
  actionBox,
  className,
  ...base
}: DescriptionListProperties) {
  const rowPart = insidePartProperties(base, row);
  const labelPart = insidePartProperties(base, labelBox);
  const valuePart = insidePartProperties(base, valueBox);
  const actionPart = insidePartProperties(base, actionBox);
  return (
    <Box
      as="dl"
      color="index"
      size="medium"
      direction="top-to-bottom"
      align="stretch"
      textAlign="start"
      gap={4}
      {...defined(base)}
      {...responsiveAttributes("data-orientation", orientation)}
      className={classNames(styles.list, className)}
    >
      {items.map((item) => (
        <Box
          key={item.id}
          gap={8}
          justify="start"
          textAlign="start"
          {...rowPart}
          className={classNames(styles.row, rowPart.className)}
        >
          <Box
            as="dt"
            justify="start"
            textAlign="start"
            {...labelPart}
            data-description-label=""
            className={classNames(styles.label, labelPart.className)}
          >
            {item.label}
          </Box>
          <Box
            as="dd"
            justify="start"
            textAlign="start"
            {...valuePart}
            data-description-value=""
            className={classNames(styles.value, valuePart.className)}
          >
            {item.loading ? <SkeletonValue label={loadingLabel} width={item.skeletonWidth} /> : item.value}
          </Box>
          {item.action !== undefined && (
            <Box
              gap={8}
              {...actionPart}
              data-description-action=""
              className={classNames(styles.action, actionPart.className)}
            >
              {item.action}
            </Box>
          )}
        </Box>
      ))}
    </Box>
  );
}
