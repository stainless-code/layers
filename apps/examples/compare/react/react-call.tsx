import { createCallable } from "react-call";

import { Question } from "./Question";

export const Root = createCallable<{ title: string }, boolean>(
  ({ call, title }) => <Question title={title} onAnswer={call.end} />,
);

export const ask = (title: string): Promise<boolean> => Root.call({ title });
