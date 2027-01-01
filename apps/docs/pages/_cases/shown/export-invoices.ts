import { card } from "./layers";
import { TOTAL, writeCsv } from "./write-csv";

export async function exportInvoices(month: string) {
  const stop = new AbortController();
  const closed = card.open({ month, done: 0, total: TOTAL });
  void closed.then(() => stop.abort());

  const file = await writeCsv(month, stop.signal, (done) =>
    card.update({ done }),
  );
  if (file) card.update({ done: TOTAL, file });
}
