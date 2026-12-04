/** catch した値は Error とは限らないので、表示用の文字列にそろえる */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
