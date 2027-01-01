export const TOTAL = 18_240;
const PART = 240;
/** Only so that you can watch. Without it, the file is there at once. */
const PAUSE = 190;
const TOWNS = ["Ashby", "Corran", "Elmside", "Hollin", "Milbrook", "Sedge"];

/** Writes a real file, part by part. Gives nothing when it was stopped. */
export const writeCsv = async (
  month: string,
  signal: AbortSignal,
  onPart: (done: number) => void,
) => {
  const rows = ["invoice,town,cubic_metres,amount"];
  for (let index = 0; index < TOTAL; index++) {
    const used = 4 + ((index * 7919) % 31);
    const amount = (used * 2.35).toFixed(2);
    rows.push(
      `K-${100_000 + index},${TOWNS[index % TOWNS.length]},${used},${amount}`,
    );
    if ((index + 1) % PART !== 0) continue;
    await new Promise((resolve) => setTimeout(resolve, PAUSE));
    if (signal.aborted) return;
    onPart(index + 1);
  }
  const blob = new Blob([rows.join("\n")], { type: "text/csv" });
  return {
    name: `invoices-${month.toLowerCase()}.csv`,
    url: URL.createObjectURL(blob),
    size: blob.size,
  };
};
