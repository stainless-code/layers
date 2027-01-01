import { bookings } from "./bookings";
import { confirm } from "./layers";

export async function cancelBooking(id: number) {
  const yes = await confirm.open({
    title: `Cancel booking ${id}?`,
    text: "Someone else can then hire the machine.",
  });
  if (yes) bookings.cancel(id);
}
