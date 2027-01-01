import { afterEach, beforeEach, expect, jest, test } from "bun:test";

import { bookings } from "./bookings";
import { cancelBooking } from "./cancel-booking";
import { deleteFile } from "./delete-file";
import { exportInvoices } from "./export-invoices";
import { folder, removed } from "./folder";
import { card, confirm, undo } from "./layers";
import { TOTAL } from "./write-csv";

const FILE = "Stair detail.dwg";
const isHidden = () =>
  folder.get().find(({ name }) => name === FILE)!.isHidden ?? false;
const rest = async (): Promise<void> => {
  for (let turn = 0; turn < 30; turn++) await Promise.resolve();
};
const wait = async (time: number): Promise<void> => {
  jest.advanceTimersByTime(time);
  await rest();
};

beforeEach(() => {
  jest.useFakeTimers();
  folder.reset();
  bookings.restore(2047);
});
afterEach(async () => {
  await wait(1000);
  jest.useRealTimers();
});

test("a yes cancels the booking, and a no keeps it", async () => {
  for (const answer of [false, true]) {
    const done = cancelBooking(2047);
    expect(confirm.current!.state.payload.title).toBe("Cancel booking 2047?");
    await confirm.dismiss(answer);
    await done;
    expect(bookings.find(2047).isCancelled).toBe(answer);
    await wait(300);
  }
});

test("the export goes on while its card is hidden, and ends with the file", async () => {
  const done = exportInvoices("December");
  await wait(190);
  expect(card.current!.state.payload.done).toBe(240);
  card.update({ isHidden: true });
  for (let part = 0; part < TOTAL / 240; part++) await wait(190);
  await done;
  const { file, isHidden: isStillHidden } = card.current!.state.payload;
  expect(isStillHidden).toBe(true);
  expect(file!.name).toBe("invoices-december.csv");
  const text = await (await fetch(file!.url)).text();
  expect(text.split("\n")).toHaveLength(TOTAL + 1);
  void card.dismiss();
});

test("closing the card stops the export", async () => {
  const done = exportInvoices("December");
  await wait(190);
  const layer = card.current!;
  void card.dismiss();
  await rest();
  await wait(190);
  await done;
  expect(layer.state.payload.done).toBe(240);
  expect(layer.state.payload.file).toBeUndefined();
});

test("the file is gone at once, and deleted only when nobody takes it back", async () => {
  const kept = deleteFile(FILE);
  expect(isHidden()).toBe(true);
  void undo.dismiss(true);
  await kept;
  expect(isHidden()).toBe(false);
  await wait(300);

  const gone = deleteFile(FILE);
  void undo.dismiss(false);
  await rest();
  expect(removed.get()).toEqual([]);
  await wait(200);
  await gone;
  expect(removed.get()).toEqual([FILE]);
  expect(isHidden()).toBe(true);
});
