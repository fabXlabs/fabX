import { baseUrl } from '#lib/api/index.js';
import { mapError } from '#lib/api/map-error.js';

export async function loginBasicAuth(username: string, password: string) {
	console.debug(`login...`);

	await logout();

	const headers = {
		Authorization: 'Basic ' + btoa(username + ':' + password)
	};
	const res = await fetch(`${baseUrl}/login?cookie=true`, {
		headers,
		credentials: 'include'
	}).then(mapError);

	console.log('...login result', res);
	return res;
}

export function validatePassword(password: string): boolean {
	const regex = new RegExp('^[!-~]{8,}$');
	return regex.test(password);
}

function randomSession(): string {
	return crypto.randomUUID();
}

async function getAuthenticationOptions(session: string): Promise<AnonymousWebauthnLoginResponse> {
	const challengeRes = await fetch(`${baseUrl}/webauthn/get-options`, {
		headers: {
			'Content-Type': 'application/json'
		},
		method: 'POST',
		body: JSON.stringify({
			session: session
		})
	}).then(mapError);

	return (await challengeRes.json()) as AnonymousWebauthnLoginResponse;
}

async function verifyAutoFillResponse(session: string, autofillResponse: Credential | null) {
	if (!autofillResponse) {
		throw new Error('Webauthn Credential not found');
	}

	const pkc = autofillResponse as PublicKeyCredential;
	const r = pkc.response as AuthenticatorAssertionResponse;

	const credentialIdArray = new Int8Array(pkc.rawId);
	const authenticatorDataArray = new Int8Array(r.authenticatorData);
	const clientDataJSONArray = new Int8Array(r.clientDataJSON);
	const signatureArray = new Int8Array(r.signature);
	const userId = r.userHandle != null ? new Int8Array(r.userHandle) : null;

	if (!userId) {
		throw new Error('UserId (userHandle) not contained in AuthenticatorAssertionResponse');
	}

	const response: AnonymousWebauthnResponseDetails = {
		session: session,
		userId: Array.from(userId),
		credentialId: Array.from(credentialIdArray),
		authenticatorData: Array.from(authenticatorDataArray),
		clientDataJSON: Array.from(clientDataJSONArray),
		signature: Array.from(signatureArray)
	};

	const res = await fetch(`${baseUrl}/webauthn/verify?cookie=true`, {
		credentials: 'include',
		headers: {
			'Content-Type': 'application/json'
		},
		method: 'POST',
		body: JSON.stringify(response)
	}).then(mapError);

	console.log('res', res);
}

// see https://passkeys.dev/docs/use-cases/bootstrapping/
export async function loginWebauthnConditionally() {
	if (
		typeof window.PublicKeyCredential !== 'undefined' &&
		typeof window.PublicKeyCredential.isConditionalMediationAvailable === 'function'
	) {
		const available = await PublicKeyCredential.isConditionalMediationAvailable();
		if (available) {
			try {
				const session = randomSession();
				const authOptions = await getAuthenticationOptions(session);

				// This call to `navigator.credentials.get()` is "set and forget."
				// The Promise will only resolve if the user successfully interacts
				// with the browser's autofill UI to select a passkey.
				const publicKey: PublicKeyCredentialRequestOptions = {
					rpId: authOptions.rpId,
					challenge: new Int8Array(authOptions.challenge),
					userVerification: 'preferred'
				};
				const webAuthnResponse = await navigator.credentials.get({
					mediation: 'conditional',
					publicKey: publicKey
				});

				await verifyAutoFillResponse(session, webAuthnResponse);
			} catch (err) {
				console.error('Error with conditional UI:', err);
			}
		}
	}
}

export async function loginWebauthn(username: string) {
	const challengeRes = await fetch(`${baseUrl}/webauthn/login`, {
		credentials: 'include',
		headers: {
			'Content-Type': 'application/json'
		},
		method: 'POST',
		body: JSON.stringify({
			username: username
		})
	}).then(mapError);

	const loginResponse = (await challengeRes.json()) as WebauthnLoginResponse;

	const userId = loginResponse.userId;

	const allowCred: PublicKeyCredentialDescriptor[] = loginResponse.credentialIds.map((e) => {
		const eArr = new Int8Array(e.values());
		return {
			id: eArr.buffer,
			type: 'public-key'
		};
	});

	const challengeArray = new Int8Array(loginResponse.challenge);

	const credential = await navigator.credentials.get({
		publicKey: {
			allowCredentials: allowCred,
			challenge: challengeArray.buffer
		}
	});

	if (!credential) {
		throw new Error('Webauthn Credential not found');
	}

	const pkc = credential as PublicKeyCredential;
	const r = pkc.response as AuthenticatorAssertionResponse;

	const credentialIdArray = new Int8Array(pkc.rawId);
	const authenticatorDataArray = new Int8Array(r.authenticatorData);
	const clientDataJSONArray = new Int8Array(r.clientDataJSON);
	const signatureArray = new Int8Array(r.signature);

	const response: WebauthnResponseDetails = {
		userId: userId,
		credentialId: Array.from(credentialIdArray),
		authenticatorData: Array.from(authenticatorDataArray),
		clientDataJSON: Array.from(clientDataJSONArray),
		signature: Array.from(signatureArray)
	};

	const res = await fetch(`${baseUrl}/webauthn/response?cookie=true`, {
		credentials: 'include',
		headers: {
			'Content-Type': 'application/json'
		},
		method: 'POST',
		body: JSON.stringify(response)
	}).then(mapError);

	console.log('res', res);
}

export async function logout() {
	return await fetch(`${baseUrl}/logout`, { credentials: 'include' }).then(mapError);
}

interface AnonymousWebauthnLoginResponse {
	rpId: string;
	challenge: number[];
}

interface WebauthnLoginResponse {
	userId: string;
	challenge: number[];
	credentialIds: number[][];
}

interface AnonymousWebauthnResponseDetails {
	session: string;
	userId: number[];
	credentialId: number[];
	authenticatorData: number[];
	clientDataJSON: number[];
	signature: number[];
}

interface WebauthnResponseDetails {
	userId: string;
	credentialId: number[];
	authenticatorData: number[];
	clientDataJSON: number[];
	signature: number[];
}
