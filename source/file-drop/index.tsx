"use client";
import { useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type {
  FileDropProperties,
  FileRejection,
  FileRejectionReason,
} from "@sharadox/graphical-user-interface-web-library/file-drop/type";
import styles from "./index.module.scss";

/**
 * Whether a file is of a type an `accept` list takes (as an input's `accept` says it: extensions such as `.png`, types
 * such as `image/png`, families such as `image/*`, separated by commas). Nothing to accept takes everything.
 *
 * @example
 * acceptsFile(file, "image/*,.pdf");
 */
export function acceptsFile(file: File, accept: string | undefined): boolean {
  const kinds = (accept ?? "")
    .split(",")
    .map((kind) => kind.trim().toLowerCase())
    .filter(Boolean);
  if (kinds.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return kinds.some((kind) =>
    kind.startsWith(".")
      ? name.endsWith(kind)
      : kind.endsWith("/*")
        ? type.startsWith(kind.slice(0, -1))
        : type === kind,
  );
}

/**
 * Sorts files into those a drop zone takes and those it turns away, with why: not an accepted type, over `maxSize`
 * bytes, or past `maxFiles` (counting only the files taken).
 *
 * @example
 * const { accepted, rejected } = sortFiles(files, { accept: "image/*", maxSize: 5_000_000, maxFiles: 1 });
 */
export function sortFiles(
  files: readonly File[],
  { accept, maxSize, maxFiles }: { accept?: string; maxSize?: number; maxFiles?: number },
): { accepted: File[]; rejected: FileRejection[] } {
  const accepted: File[] = [];
  const rejected: FileRejection[] = [];
  for (const file of files) {
    const reason: FileRejectionReason | undefined = !acceptsFile(file, accept)
      ? "type"
      : maxSize !== undefined && file.size > maxSize
        ? "size"
        : maxFiles !== undefined && accepted.length >= maxFiles
          ? "count"
          : undefined;
    if (reason) rejected.push({ file, reason });
    else accepted.push(file);
  }
  return { accepted, rejected };
}

const UNITS = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;

/**
 * A file's size in the locale, in the closest unit (1000 to the next), to a tenth.
 *
 * @example
 * formatFileSize(2_500_000, "en"); // "2.5 MB"
 */
export function formatFileSize(bytes: number, locale: string): string {
  const step = Math.min(UNITS.length - 1, Math.max(0, Math.floor(Math.log10(Math.max(bytes, 1)) / 3)));
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: UNITS[step],
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(bytes / 1000 ** step);
}

/** Whether a drag carries files (not text or a link). */
const carriesFiles = (event: DragEvent) => [...(event.dataTransfer?.types ?? [])].includes("Files");

/**
 * A drop zone for files, with a real file input behind its choose button: dropped or chosen, the files it takes
 * (`accept`, `maxSize`, `maxFiles`; one unless `multiple`) go to `onFiles`, and those it turns away to `onReject`,
 * their messages (`errors`, one per reason, passed in) showing under it as an alert in the error color. It only hands
 * files out: no uploading. Dragging files over it shows its active state; the keyboard reaches its button. With
 * `showFiles` it lists the files it took last, each with its size.
 *
 * It builds on Box: every base property reaches the zone and wins over its defaults (an outlined index medium column,
 * padded 24, enabled; active while files are over it, disabled with `disabled`). Its parts, `button` (always a
 * button), `fileList` and `errorBox`, take the zone's color (on a filled zone, the text on its fill), color style,
 * corner, line, size and glass, then their own.
 *
 * @example
 * <FileDrop label="Choose a Picture" description="Drop a picture here, or" accept="image/*" maxSize={5_000_000}
 *   errors={{ type: "Only pictures.", size: "Up to 5 MB." }} onFiles={([picture]) => setPicture(picture)} />
 */
export function FileDrop({
  label,
  description,
  accept,
  multiple = false,
  maxSize,
  maxFiles = multiple ? undefined : 1,
  name,
  disabled = false,
  onFiles,
  onReject,
  errors = {},
  showFiles = false,
  locale = "en",
  button,
  fileList,
  errorBox,
  className,
  children,
  ...base
}: FileDropProperties) {
  const [dragging, setDragging] = useState(false);
  const [reasons, setReasons] = useState<FileRejectionReason[]>([]);
  const [taken, setTaken] = useState<File[]>([]);
  // How many of the zone's elements the drag is over: entering a child comes before leaving its parent.
  const depth = useRef(0);
  const inputId = useId();
  const errorId = useId();
  const take = (files: readonly File[]) => {
    if (files.length === 0) return;
    const { accepted, rejected } = sortFiles(files, { accept, maxSize, maxFiles });
    setReasons([...new Set(rejected.map((each) => each.reason))]);
    if (accepted.length > 0) {
      setTaken(accepted);
      onFiles(accepted);
    }
    if (rejected.length > 0) onReject?.(rejected);
  };
  const over = (event: DragEvent<HTMLElement>) => {
    if (disabled || !carriesFiles(event)) return false;
    // Taking the drag: the browser lets it drop here instead of opening the file.
    event.preventDefault();
    setDragging(true);
    return true;
  };
  const messages = reasons.map((reason) => errors[reason]).filter((message) => message !== undefined);
  const inside = insidePartProperties(base, undefined);
  const listPart = insidePartProperties(base, fileList);
  const errorPart = insidePartProperties({ ...inside, color: "error" }, errorBox);
  return (
    <Box
      variant="outlined"
      color="index"
      size="medium"
      direction="top-to-bottom"
      gap={8}
      padding={24}
      {...defined(base)}
      state={disabled ? "disabled" : dragging ? "active" : (base.state ?? "enabled")}
      data-file-drop=""
      className={classNames(styles.zone, className)}
      onDragEnter={(event: DragEvent<HTMLElement>) => {
        if (over(event)) depth.current += 1;
      }}
      onDragOver={over}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDrop={(event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        depth.current = 0;
        setDragging(false);
        if (!disabled) take([...event.dataTransfer.files]);
      }}
    >
      {description !== undefined && <p className={styles.description}>{description}</p>}
      <Button
        {...ownProperties(insidePartProperties(base, button), {
          disabled,
          ...(messages.length > 0 && { "aria-describedby": errorId }),
          onClick: () => document.getElementById(inputId)!.click(),
        })}
      >
        {label}
      </Button>
      <input
        id={inputId}
        type="file"
        className={styles.input}
        accept={accept}
        multiple={multiple}
        name={name}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          const files = [...event.target.files!];
          // Cleared, so choosing the same file again still tells.
          event.target.value = "";
          take(files);
        }}
      />
      {showFiles && taken.length > 0 && (
        <Box
          as="ul"
          direction="top-to-bottom"
          align="stretch"
          gap={4}
          {...listPart}
          data-file-list=""
          className={classNames(styles.list, listPart.className)}
        >
          {taken.map((file, index) => (
            <li key={`${index}-${file.name}`} className={styles.file}>
              <span className={styles.name}>{file.name}</span>
              <span className={styles.size}>{formatFileSize(file.size, locale)}</span>
            </li>
          ))}
        </Box>
      )}
      {messages.length > 0 && (
        <Box
          direction="top-to-bottom"
          gap={4}
          {...errorPart}
          id={errorId}
          role="alert"
          data-file-errors=""
          className={classNames(styles.errors, errorPart.className)}
        >
          <ul className={styles.messages}>
            {messages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </Box>
      )}
      {children}
    </Box>
  );
}
