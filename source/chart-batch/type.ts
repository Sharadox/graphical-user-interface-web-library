/** Marks drawn alike, together: their look's key and their places in the model, in drawing order. */
export interface ChartBatch {
  key: string;
  marks: readonly number[];
}
