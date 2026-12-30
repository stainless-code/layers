import { expect, it } from "bun:test";

import type { LayerComponentProps } from "@stainless-code/layers";
import { LayerClient } from "@stainless-code/layers";
import { createResource, Suspense } from "solid-js";
import { createComponent, isServer, renderToStringAsync } from "solid-js/web";

import { createStackHook, useLayerClient } from "./index";

// What an app has in a module, so that all requests of a server share it.
const { StackProvider, AppHost, useAppStack } = createStackHook();
const Dialog = (props: LayerComponentProps<string, void>) =>
  `private dialog of ${props.payload}`;

/** Renders a page that waits for data, and opens a dialog for `user` meanwhile. */
function request(user: string | undefined, wait: number) {
  const Page = () => {
    const app = useAppStack();
    if (user)
      void app.open({ key: ["hello"], payload: user, component: Dialog });
    const [data] = createResource(
      () => new Promise((r) => setTimeout(() => r("data"), wait)),
    );
    return [data, createComponent(AppHost, {})] as never;
  };
  return renderToStringAsync(() =>
    createComponent(StackProvider, {
      get children() {
        return createComponent(Suspense, {
          get children() {
            return createComponent(Page, {}) as never;
          },
        });
      },
    }),
  );
}

it("on a server, no request sees the dialog of another one", async () => {
  expect(isServer).toBe(true);
  const [ada, nobody, bob] = await Promise.all([
    request("Ada", 20),
    request(undefined, 5),
    request("Bob", 10),
  ]);
  const later = await request(undefined, 0);
  expect(ada).toContain("private dialog of Ada");
  expect(ada).not.toContain("Bob");
  expect(bob).toContain("private dialog of Bob");
  expect(bob).not.toContain("Ada");
  for (const html of [nobody, later]) expect(html).not.toContain("private");
});

it("a provider keeps its client; one that is passed is shared", async () => {
  const seen: LayerClient[] = [];
  const Probe = () => (seen.push(useLayerClient(), useLayerClient()), "");
  const provide = (Provider: typeof StackProvider, client?: LayerClient) =>
    renderToStringAsync(() =>
      createComponent(Provider, {
        client,
        get children() {
          return [createComponent(Probe, {}), createComponent(Probe, {})];
        },
      }),
    );
  await provide(StackProvider);
  await provide(StackProvider);
  expect(new Set(seen.splice(0)).size).toBe(2);

  const client = new LayerClient();
  const shared = createStackHook({ client }).StackProvider;
  await provide(shared);
  await provide(shared);
  await provide(StackProvider, client);
  expect(new Set(seen)).toEqual(new Set([client]));
});
