const numberFormat = new Intl.NumberFormat("en-US");

/** 桁区切り付きの件数。"1,610" */
export const formatCount = (count: number): string => numberFormat.format(count);

/** "1 action" / "1,610 actions" */
export const countLabel = (count: number, noun = "action"): string => `${formatCount(count)} ${noun}${count === 1 ? "" : "s"}`;
