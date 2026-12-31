<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { addWebauthnIdentity } from '#lib/api/users.js';
	import type { FabXError } from '#lib/api/model/error.js';
	import type { User } from '#lib/api/model/user.js';
	import { browser } from '$app/env';

	interface Props {
		me: User;
		error: FabXError | null;
	}

	let { me, error = $bindable() }: Props = $props();

	let passkeyAvailable: boolean | undefined = $state(undefined);

	// see https://passkeys.dev/docs/use-cases/bootstrapping/#opting-the-user-into-passkeys
	async function calcPasskeyAvailable() {
		const capabilities = await PublicKeyCredential.getClientCapabilities();
		passkeyAvailable = capabilities.passkeyPlatformAuthenticator === true;
	}

	async function addPasskey() {
		error = null;

		await addWebauthnIdentity(fetch, me.id).catch((e) => {
			error = e;
			return '';
		});
	}

	if (browser) {
		calcPasskeyAvailable();
	}
</script>

<Button onclick={addPasskey} disabled={!passkeyAvailable}>Add Passkey</Button>
{#if passkeyAvailable === false}
	<p class="text-sm text-red-600">Error: Passkeys are not supported on this platform.</p>
{/if}
