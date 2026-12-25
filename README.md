# DeepSeek account balance

[简体中文](README.zh_CN.md) | English (US) | [繁體中文](README.zh_TW.md)

> Built by DeepSeek V4.1 Flash High.

A clickable DeepSeek balance card at the right end of the composer stats bar. The plugin uses the `DEEPSEEK_API_KEY` already configured in DSH and calls the official balance endpoint from the Host; the browser never receives the key.

## Installation

Requires DeepSeek Harness (DSH) 0.3.x (developed and tested with 0.3.0-rc.4) and a DeepSeek API key already configured in **Settings → Models**.

1. Clone this repository, or download the ZIP and extract it to a permanent folder.
2. In DSH, open **Plugins** and click **Add plugin**.
3. Enter the absolute path to this folder, or the repository's GitHub URL, and click **Install**.
4. The bundle is enabled after installation. The balance card appears at the right end of the composer stats bar. If DSH asks for a restart, restart it.

No extra plugin configuration is required. To update, pull the latest code and install it again from the Plugins page.

## Response body fields

`GET https://api.deepseek.com/user/balance` returns a JSON object. Official example:

```json
{
  "is_available": true,
  "balance_infos": [
    {
      "currency": "CNY",
      "total_balance": "110.00",
      "granted_balance": "10.00",
      "topped_up_balance": "100.00"
    }
  ]
}
```

| Field | Type | Description |
| --- | --- | --- |
| `is_available` | `boolean` | Whether the account has enough balance for API calls. |
| `balance_infos` | `object[]` | Balance entries, grouped by currency. |

Each `balance_infos` entry contains:

| Field | Type | Description |
| --- | --- | --- |
| `currency` | `string` | Currency. Documented values: `CNY`, `USD`. |
| `total_balance` | `string` | Total available balance, including unexpired granted balance and topped-up balance. |
| `granted_balance` | `string` | Granted balance that has not expired. |
| `topped_up_balance` | `string` | Topped-up balance. |

The amount fields are decimal strings, not numbers. When both granted and topped-up balances are available, charges are deducted from grants first. See [Get User Balance](https://api-docs.deepseek.com/api/get-user-balance/) and [Models & Pricing](https://api-docs.deepseek.com/quick_start/pricing/) (Deduction Rules).

The API schema marks these fields optional. For this plugin, the Host requires `is_available` to be a boolean and treats a missing or `null` `balance_infos` as an empty array. Each balance entry must contain a non-blank `currency` and string values for the three amount fields. Other fields are discarded.

## How it works

- The card checks your balance when it first appears. It refreshes once after observing a completed turn; opening the details also refreshes when the last successful check is more than 30 seconds old. Use **Refresh** for a manual update.
- Click the card to open the details. Press `Esc` or click outside to close. If a refresh fails, the last successful data stays visible with an **Update failed** notice. When `is_available` is `false`, the card shows **Unavailable** even if the amount is nonzero.
- The first `balance_infos` entry is shown as the main balance; the rest are listed under **Other currencies**. An empty array shows an empty-state message.
- The details dialog uses theme-aware liquid glass: blur, saturation and edge refraction come from the live backdrop, while tinting follows DSH theme tokens rather than a fixed palette.
- The UI is available in English (US), Simplified Chinese and Traditional Chinese. Bundle: `@local/dsh-account-balance`; the source is in this directory. Disabling or removing it on the Plugins page removes the card and its Host route.
