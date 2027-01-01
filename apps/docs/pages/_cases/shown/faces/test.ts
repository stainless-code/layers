import { bookings } from "../bookings";
import { cancelBooking } from "../cancel-booking";
import { confirm } from "../layers";
import { expect, test } from "../runner";

test("cancels a booking after a yes", async () => {
  const done = cancelBooking(2047);
  await confirm.dismiss(true);
  await done;
  expect(bookings.find(2047).isCancelled).toBe(true);
});
