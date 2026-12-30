<script lang="ts">
  import type { LayerCallContext } from "@stainless-code/svelte-layers";

  import type { Invitation, Team } from "./invite";
  import Modal from "./Modal.svelte";

  let {
    call,
    payload,
  }: {
    call: LayerCallContext<Team, Invitation | undefined>;
    payload: Team;
  } = $props();

  let email = $state("");
  let role = $state("Reader");

  function submit(event: SubmitEvent) {
    event.preventDefault();
    void call.end({ email, role });
  }
</script>

<Modal title="Invite to {payload.team}" onclose={() => call.end()}>
  <form onsubmit={submit}>
    <label>Email <input bind:value={email} type="email" required /></label>
    <label>
      Role
      <select bind:value={role}>
        <option>Reader</option>
        <option>Editor</option>
      </select>
    </label>
    <button type="button" onclick={() => call.end()}>Cancel</button>
    <button>Invite</button>
  </form>
</Modal>
