import { store } from "./store";
export interface Booking {
  id: number;
  what: string;
  who: string;
  when: string;
  isCancelled?: boolean;
}
const all: readonly Booking[] = [
  {
    id: 2045,
    what: "Mini digger, 1.5 t",
    who: "Brook Lane Gardens",
    when: "Mon 11 Jan, 3 days",
  },
  {
    id: 2046,
    what: "Concrete mixer, 150 l",
    who: "R. Okafor",
    when: "Tue 12 Jan, 1 day",
  },
  {
    id: 2047,
    what: "Scissor lift, 8 m",
    who: "Hallam Signs",
    when: "Wed 13 Jan, 2 days",
  },
  {
    id: 2048,
    what: "Floor sander",
    who: "M. Lindqvist",
    when: "Fri 15 Jan, 2 days",
  },
  {
    id: 2049,
    what: "Plate compactor",
    who: "Dunmore Paving",
    when: "Fri 15 Jan, 4 days",
  },
];
const list = store(all);
const mark = (id: number, isCancelled: boolean): void =>
  list.set(
    list
      .get()
      .map((booking) =>
        booking.id === id ? { ...booking, isCancelled } : booking,
      ),
  );
export const bookings = {
  ...list,
  find: (id: number) => list.get().find((booking) => booking.id === id)!,
  cancel: (id: number) => mark(id, true),
  restore: (id: number) => mark(id, false),
};
