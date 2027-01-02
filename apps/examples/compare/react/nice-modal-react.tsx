import { create, Provider, show, useModal } from "@ebay/nice-modal-react";

import { Question } from "./Question";

const Confirm = create(({ title }: { title: string }) => {
  const modal = useModal();
  return (
    <Question
      title={title}
      onAnswer={(ok) => {
        modal.resolve(ok);
        modal.remove();
      }}
    />
  );
});

export const ask = async (title: string): Promise<boolean> =>
  (await show(Confirm, { title })) as boolean;

export const Root = () => <Provider />;
