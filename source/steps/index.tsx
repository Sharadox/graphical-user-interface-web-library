"use client";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { BoxDirection, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { responsiveAttributes, responsiveMap } from "@sharadox/graphical-user-interface-web-library/responsive";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import type {
  StepStatus,
  StepsOrientation,
  StepsProperties,
} from "@sharadox/graphical-user-interface-web-library/steps/type";
import styles from "./index.module.scss";

/** A column on phones (each step on its own line, top to bottom), a row from 640 pixels wide. */
const DEFAULT_ORIENTATION: Responsive<StepsOrientation> = { base: "vertical", 640: "horizontal" };

/**
 * The steps of a multi-step flow, in order: each done (its marker a check), current (its marker active, the item
 * `aria-current="step"`) or upcoming (its number), a line in the line style joining each to the next. By default a
 * column on phones (top to bottom, each step on its own line) and a row from 640 pixels wide; `orientation` sets one
 * for every width (`"horizontal"`, `"vertical"`) or per breakpoint (`{ base: "vertical", 960: "horizontal" }`); start and end
 * follow the reading direction. Across, a connector takes only the room between its step and the next: a step's words
 * go under its marker once they don't fit beside it, and the next steps go on a new row once the row can't hold them.
 * With `onStepClick`, done steps are buttons, to go back to them.
 *
 * It builds on Box: every base property reaches its list (an `ol`) and wins over its defaults. Its parts take its
 * color (on a filled one, the text on its fill), color style, corner, line, size and glass, then their own: `step`
 * (each `li`), `stepContent` (what each shows), `stepButton` (a done step's button, transparent), `marker` (an outlined
 * square), `labelBox`, `descriptionBox` and `connector`.
 *
 * @example
 * <Steps label="Checkout" doneLabel="Done" steps={[{ label: "Account" }, { label: "Payment" }]} current={1} onStepClick={setStep} />
 */
export function Steps(properties: StepsProperties) {
  const {
    label,
    steps,
    current,
    doneLabel,
    onStepClick,
    orientation = DEFAULT_ORIENTATION,
    step,
    stepContent,
    stepButton,
    marker,
    labelBox,
    descriptionBox,
    connector,
    className,
    ...base
  } = properties;
  const direction = responsiveMap(orientation, (each): BoxDirection =>
    each === "vertical" ? "top-to-bottom" : "left-to-right",
  );
  const part = (own: PartProperties | undefined, name: string, ...more: string[]) => {
    const each = insidePartProperties(base, own);
    return { ...each, "data-part": name, className: classNames(styles[name], ...more, each.className) };
  };
  return (
    <Box
      as="ol"
      color="index"
      direction={direction}
      justify="start"
      align="stretch"
      gap={8}
      {...defined(base)}
      aria-label={label}
      {...responsiveAttributes("data-orientation", orientation)}
      className={classNames(styles.steps, className)}
    >
      {steps.map((each, index) => {
        const status: StepStatus = index < current ? "done" : index === current ? "current" : "upcoming";
        const shown = (
          <>
            <Box
              variant="outlined"
              square
              state={status === "current" ? "active" : "enabled"}
              {...part(marker, "marker")}
            >
              {status === "done" ? <Icon name="check" label={doneLabel} /> : index + 1}
            </Box>
            <span className={styles.text}>
              <Box as="span" justify="start" textAlign="start" {...part(labelBox, "label")}>
                {each.label}
              </Box>
              {each.description !== undefined && (
                <Box as="span" justify="start" textAlign="start" {...part(descriptionBox, "description")}>
                  {each.description}
                </Box>
              )}
            </span>
          </>
        );
        const contentLook = { gap: 8 as const, justify: "start" as const };
        return (
          <Box
            key={index}
            as="li"
            direction={direction}
            justify="start"
            align="start"
            gap={8}
            {...part(step, "step")}
            data-status={status}
            {...(status === "current" && { "aria-current": "step" })}
          >
            {onStepClick && status === "done" ? (
              <Button
                variant="transparent"
                {...contentLook}
                {...part({ ...stepContent, ...stepButton }, "content")}
                onClick={() => onStepClick(index)}
              >
                {shown}
              </Button>
            ) : (
              <Box as="span" {...contentLook} {...part(stepContent, "content")}>
                {shown}
              </Box>
            )}
            {index < steps.length - 1 && <Box as="span" aria-hidden="true" {...part(connector, "connector")} />}
          </Box>
        );
      })}
    </Box>
  );
}
