import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import { useEffect, useState } from "react";
import { createHashRouter, Link, Outlet, useBlocker } from "react-router";
import { RouterProvider } from "react-router/dom";

import { leave } from "../../unsaved-changes/react/leave";

const drafts = { saved: "Dear Ada," };

// #region code
function Letter() {
  const dialog = useLayer(leave);
  const [text, setText] = useState(drafts.saved);
  const blocker = useBlocker(text !== drafts.saved);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    void dialog.open(undefined).then((answer) => {
      if (answer === "stay") return blocker.reset();
      if (answer === "save") drafts.saved = text;
      blocker.proceed();
    });
  }, [blocker]);

  return (
    <>
      <label>
        Your letter{" "}
        <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <Link to="/inbox">Inbox</Link>
    </>
  );
}
// #endregion

const Inbox = () => (
  <>
    <p role="status">In your inbox: {drafts.saved}</p>
    <Link to="/">Write</Link>
  </>
);

const router = createHashRouter([
  {
    element: (
      <StackProvider>
        <Outlet />
        <StackOutlet />
      </StackProvider>
    ),
    children: [
      { path: "/", element: <Letter /> },
      { path: "/inbox", element: <Inbox /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
