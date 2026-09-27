# Kraken Pro setup for MASTER Crypto Trader

## Account-side setup

Create the API key in Kraken Pro under Settings -> API.

Recommended permissions for the first integration stage:
- Query Funds
- Query Open Orders & Trades
- Query Closed Orders & Trades
- Modify Orders
- Cancel/Close Orders

Do NOT enable:
- Withdraw Funds
- Add Withdrawal Addresses
- Update Withdrawal Addresses
- Deposit Funds
- Earn permissions

The bot does not need funding or withdrawal access.

Keep the API key and private key out of Git, local environment files committed to the repository, issue comments, chat messages, screenshots, and logs. Kraken states that the key pair is equivalent to account credentials and the private key is shown only when the key is created.

## Security settings

- IP allowlisting: leave unset until the permanent runtime IP is known; then restrict the key to that runtime IP/range.
- Key expiration: use a bounded expiration where operationally acceptable; renew through normal change control.
- API-key 2FA: enable only after the runtime client explicitly supports the required OTP flow.
- Nonce window: use the default unless runtime evidence shows a custom window is required.

## Integration rule

The MASTER repository remains fail-closed:
- live trading is disabled by default;
- no withdrawal endpoints exist in the client;
- the client accepts only SELL orders in the guarded live path;
- enabling live trading requires an explicit release state in addition to the runtime flag.

## User action required

The account owner must perform the Kraken login/2FA and API-key creation. The secret must never be pasted into ChatGPT. Put the credentials directly into the controlled runtime secret store after the runtime host is selected.
