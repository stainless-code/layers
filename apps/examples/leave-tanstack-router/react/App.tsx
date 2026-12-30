import {
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import {
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
  useBlocker,
} from "@tanstack/react-router";
import { useState } from "react";

import { leave } from "../../unsaved-changes/react/leave";

const drafts = { saved: "Dear Ada," };

// #region code
function Letter() {
  const dialog = useLayer(leave);
  const [text, setText] = useState(drafts.saved);

  useBlocker({
    shouldBlockFn: async () => {
      if (text === drafts.saved) return false;
      const answer = await dialog.open(undefined);
      if (answer === "save") drafts.saved = text;
      return answer === "stay";
    },
  });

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

const root = createRootRoute({
  component: () => (
    <StackProvider>
      <Outlet />
      <StackOutlet />
    </StackProvider>
  ),
});
const router = createRouter({
  history: createHashHistory(),
  routeTree: root.addChildren([
    createRoute({ getParentRoute: () => root, path: "/", component: Letter }),
    createRoute({
      getParentRoute: () => root,
      path: "/inbox",
      component: Inbox,
    }),
  ]),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
