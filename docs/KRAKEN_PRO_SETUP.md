# Kraken Pro setup for MASTER Crypto Trader

## Phase 1 — read-only integration

The current MASTER release contains a read-only Kraken client. Create a dedicated API key for this stage.

Create it in Kraken Pro:
1. Sign in to Kraken Pro.
2. Open the account menu.
3. Select Settings.
4. Open API.
5. Create API key. citehttps://support.kraken.com/nl/articles/how-to-create-an-api-key-on-kraken-pro?mode=consumerapp

Use a name such as `MASTER-PAPER-READ`.

Enable only:
- Query Funds
- Query Open Orders & Trades
- Query Closed Orders & Trades

Do not enable:
- Modify Orders
- Cancel/Close Orders
- Withdraw Funds
- Add Withdrawal Addresses
- Update Withdrawal Addresses
- Deposit Funds
- Earn

The current client does not need write permissions. Kraken documents that Query Funds provides balance access and that trading requires Modify Orders; Cancel/Close Orders is needed for cancelling open orders. citehttps://support.kraken.com/articles/360000919966-how-to-create-an-api-key

The withdrawal-address permission is deliberately excluded because it lets an API key add or remove eligible withdrawal addresses. citehttps://support.kraken.com/nl/articles/withdrawal-addresses-api-permission

## Phase 2 — only after live release

Do not create a live trading key yet.

After the separate MASTER live specification passes, a new dedicated trading key can be created with only the permissions proven necessary for the released runtime. The live key must not include withdrawal or withdrawal-address permissions.

Using separate API keys for different tasks is supported by Kraken and can reduce the blast radius of a compromised key. citehttps://support.kraken.com/articles/360001163666-how-many-api-keys-can-i-generate-

## Key security

Treat the API key and private key as account credentials. Kraken states that the key pair is equivalent to account username/password credentials. citehttps://support.kraken.com/nl/articles/api-key-security

The private key is shown only when the key is created, so store it immediately in a password manager or the controlled runtime secret store. Never paste it into ChatGPT, GitHub issues, source code, screenshots or logs. citehttps://support.kraken.com/articles/360001163666-how-many-api-keys-can-i-generate-

Do not enable API-key 2FA until the runtime client explicitly supports the selected 2FA flow. Kraken documents that API-key 2FA causes the key's API calls to require the configured second factor. citehttps://support.kraken.com/nl/articles/360000714526-how-does-two-factor-authentication-2fa-for-api-keys-work-

## User-side actions

You must perform the Kraken login/2FA and API-key creation yourself. The secret must never be sent through this chat.

For the first integration, report only:
`KRAKEN READ-ONLY KEY CREATED`

Do not send the key or private secret.
