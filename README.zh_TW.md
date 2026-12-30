# DeepSeek 帳戶餘額

[简体中文](README.zh_CN.md) | [English (US)](README.md) | 繁體中文

> 本專案由 DeepSeek V4.1 Flash High 完成。

顯示在輸入框下方統計列右側的可點選 DeepSeek 餘額卡片。外掛在 Host 端沿用 DSH 已設定的 `DEEPSEEK_API_KEY` 呼叫官方餘額端點，瀏覽器不會取得金鑰。

## 安裝

需要 DeepSeek Harness（DSH）`^0.4.0-rc.2`（已在 0.4.0-rc.2 驗證），並已在 **設定 → 模型** 中設定好 DeepSeek API Key。

1. 複製本儲存庫，或下載 ZIP 並解壓縮到一個固定目錄。
2. 開啟 DSH 的 **外掛** 頁面，點選 **新增外掛**。
3. 輸入本目錄的絕對路徑（或本儲存庫的 GitHub 網址），點選 **安裝**。
4. 安裝後外掛預設啟用，輸入框下方的統計列右側會出現餘額卡片。若 DSH 提示需要重新啟動，請重新啟動。

不需要額外的外掛設定。更新時取得最新程式碼，在外掛頁面重新安裝即可。

## 回應主體欄位

`GET https://api.deepseek.com/user/balance` 會傳回 JSON 物件，官方範例：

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

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `is_available` | `boolean` | 帳戶目前是否有足夠餘額可呼叫 API。 |
| `balance_infos` | `object[]` | 各幣別的餘額明細。 |

`balance_infos` 中的每筆餘額包含：

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `currency` | `string` | 幣別。官方文件列出的值為 `CNY`、`USD`。 |
| `total_balance` | `string` | 總可用餘額，包含未到期贈金餘額與儲值餘額。 |
| `granted_balance` | `string` | 尚未到期的贈金餘額。 |
| `topped_up_balance` | `string` | 儲值餘額。 |

金額欄位是十進位字串，不是數字。贈金餘額與儲值餘額同時存在時，扣款優先使用贈金餘額。詳見 [查詢餘額](https://api-docs.deepseek.com/zh-cn/api/get-user-balance/) 與 [模型與價格](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) 的「扣費規則」。

官方文件將這些欄位標為選填。對此此外掛，Host 端要求 `is_available` 為布林值；若未提供 `balance_infos` 或值為 `null`，會視為空陣列。每筆餘額必須包含非空白的 `currency`，以及三個金額欄位的字串值。其他回應欄位會被丟棄。

## 運作方式

- 卡片首次顯示時查詢一次；觀察到一輪任務執行完畢後，自動重新整理一次。開啟詳情時，若上次成功查詢已超過 30 秒也會重新整理。需要手動更新時，按「重新整理」即可。
- 按一下卡片即可查看詳情，按 `Esc` 或點選卡片外部關閉。重新整理失敗時會保留上次成功取得的資料，並顯示「重新整理失敗」；`is_available` 為 `false` 時，即使金額不為零，卡片也會顯示「無法使用」。
- 卡片以 `balance_infos` 第一筆作為主餘額，其餘幣別列在「其他幣別」下；空陣列會顯示沒有餘額資訊的提示。
- 詳情彈窗的液態玻璃效果會隨 DSH 主題取色：背景模糊、增豔與邊緣折射都取自彈窗後方的即時畫面，著色跟隨 DSH 主題變數，而非固定配色。
- 介面支援繁體中文、English (US) 和簡體中文。外掛套件為 `@local/dsh-account-balance`，原始碼位於目前目錄；在「外掛」頁面停用或移除後，卡片與對應的 Host 路由會一併移除。
