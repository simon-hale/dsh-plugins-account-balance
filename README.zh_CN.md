# DeepSeek 账户余额

简体中文 | [English (US)](README.md) | [繁體中文](README.zh_TW.md)

> 本项目由Deepseek V4.1 Flash High完成

输入框下方统计栏右侧的可点击余额卡片。插件在 Host 端复用 DSH 已配置的 `DEEPSEEK_API_KEY` 调用官方余额接口，浏览器不会拿到密钥。

## 安装

需要 DeepSeek Harness（DSH）`^0.4.0-rc.2`（已在 0.4.0-rc.2 验证），并已在 **设置 → 模型** 中配置好 DeepSeek API Key。

1. 克隆本仓库，或下载 ZIP 并解压到一个固定目录。
2. 打开 DSH 的 **插件** 页面，点击 **添加插件**。
3. 输入本目录的绝对路径（或本仓库的 GitHub 地址），点击 **安装**。
4. 安装后插件默认启用，输入框下方统计栏右侧会出现余额卡片。如果 DSH 提示需要重启，请重启。

不需要额外的插件配置。更新时拉取最新代码，在插件页重新安装即可。

## 响应体字段

`GET https://api.deepseek.com/user/balance` 返回 JSON 对象，官方示例：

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

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `is_available` | `boolean` | 账户当前是否有足够余额发起 API 调用。 |
| `balance_infos` | `object[]` | 各币种的余额明细。 |

`balance_infos` 中的每个余额项包含：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `currency` | `string` | 币种。官方文档列出的值为 `CNY`、`USD`。 |
| `total_balance` | `string` | 总可用余额，包含未过期赠金余额与充值余额。 |
| `granted_balance` | `string` | 尚未过期的赠金余额。 |
| `topped_up_balance` | `string` | 充值余额。 |

金额字段是十进制字符串，不是数字。赠金余额与充值余额同时存在时，扣费优先使用赠金余额。详见 [查询余额](https://api-docs.deepseek.com/zh-cn/api/get-user-balance/) 与 [模型与价格](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) 的“扣费规则”。

官方接口定义将这些字段标为可选。对此插件，Host 要求 `is_available` 为布尔值；`balance_infos` 缺失或为 `null` 时按空数组处理。每个余额项必须包含非空白的 `currency`，以及三个金额字段的字符串值。其他响应字段会被丢弃。

## 使用说明

- 卡片首次显示时查询一次；观察到一轮任务运行结束后自动刷新一次。打开详情时，若上次成功查询已超过 30 秒也会刷新。需要手动更新时，点击“刷新”即可。
- 点击卡片查看详情，按 `Esc` 或点击卡片外部关闭。刷新失败时保留上次成功的数据并提示“刷新失败”；`is_available` 为 `false` 时，即使金额不为零，卡片也会显示“不可用”。
- 卡片以 `balance_infos` 第一项为主余额，其余币种列在“其他币种”下；空数组显示无余额信息提示。
- 详情弹窗的液态玻璃效果会随 DSH 主题取色：背景模糊、增饱和和边缘折射都来自弹窗后的实时画面，着色跟随 DSH 主题变量，而非固定色板。
- 界面支持简体中文、English (US) 和繁體中文。插件包为 `@local/dsh-account-balance`，源码在当前目录；在插件页停用或卸载后，卡片和对应的 Host 路由会一并移除。
