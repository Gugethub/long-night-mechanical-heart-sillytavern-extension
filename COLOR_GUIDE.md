# 酒馆配色入门：用实际区域选择器改颜色

本插件提供日间黑白反转、酒馆原配色、10 套快捷预设和四个手动色值。若想只改某个区域，可以在你当前酒馆客户端的自定义 CSS 编辑器或用户样式文件中追加 CSS；不同客户端的编辑入口可能不同。

## 自定义配色如何配合《长夜&机械之心》主题

选择“自定义配色”后，插件会用底色、内容面、文字和强调色四个色值推导整套界面颜色：页面底色、消息卡片、正文、边框、刻度线、阴影和按钮状态。主题里的顶栏 SVG 线稿图标、PRIVATE / WORLD、音轨与 REC 装饰文字、头像表盘、心电图线、底部星盘控制舱和发送键都会保留原来的形状与位置，只换成调色板颜色。底部输入框上沿还会多出一条与主题同款的心电图分隔线，沿输入框上沿断口并与左右圆角边框衔接、不横贯右侧发送键；输入框原 1px 顶边线、聊天区底边线和输入框聚焦时的焦点描边一并隐去，让心电线单独做分隔；颜色随调色板、日间反转和酒馆原配色变化，手机、桌面与横屏都不遮挡输入、发送键和下排控制舱。

10 套预设分浅色 6 套、深色 4 套；停止和录音类按钮会按底色明暗自动调整信号红，不跟强调色混在一起。发送键分可用态、未连接 API 的待机态和生成中让位给停止键三种状态；选项、扩展菜单、播放、暂停、停止、替身发言和继续按钮各有独立配色。酒馆自身的设置页、“主题颜色”抽屉、标签和复选框也沿用同一套调色板，不会出现浅底浅字。想微调局部时，再用下面的选择器追加规则即可。

## 先认颜色属性

- `color`：文字颜色。
- `background-color`：背景颜色。
- `border-color`：边框颜色。

十六进制颜色写成 `#RRGGBB`，例如 `#fff9fc`。改动时建议一次只改一块区域；保存后检查文字与背景是否清楚，再继续改下一处。

## 常用区域选择器

| 想调整的位置 | 选择器 | 用途 |
| --- | --- | --- |
| 页面与主栏 | `body`、`#sheld` | 页面底色和主要内容容器 |
| 顶部工具栏 | `#top-bar` | 顶栏文字、底色、边线 |
| 聊天区域 | `#chat` | 聊天记录整体背景 |
| 玩家发出的消息块 | `#chat .mes[is_user="true"] .mes_block` | 只改玩家消息卡片，不影响角色消息 |
| 输入框 | `#send_textarea` | 输入文字、输入框背景和边框 |
| 世界书 | `#WorldInfo`、`#WorldInfo .world_entry` | 世界书整体与单条条目 |
| 世界书文本框 | `#WorldInfo .text_pole` | 世界书中的文字输入区域 |
| 人设管理列表 | `#user_avatar_block .avatar-container.selected` | 当前选中的用户 Persona 卡片 |
| 角色选择列表 | `#rm_print_characters_block .character_select` | 角色列表中的角色卡片 |
| Persona 管理区域 | `#PersonaManagement` | Persona 管理页面的外层区域 |

角色选择列表和 Persona 列表是两个不同区域：`.character_select` 用于角色列表卡片；`.avatar-container.selected` 用于用户 Persona 列表中的选中项。不要把角色列表卡片选择器当成人设头像选择器使用；`.selected` 是当前选中状态，不等于默认 Persona。

## 可复制示例：统一底色，再单独改玩家消息

下面例子以本插件选择“自定义配色”为前提。插件会为通用表面设置颜色；示例加上 `html.jy-lmh-custom`，并对局部颜色使用 `!important`，这样更容易覆盖插件的通用色。把整段加入自定义 CSS 后，可按需改色值或删掉不需要的区域。

```css
:root {
  --demo-panel: #fff9fc;
  --demo-text: #412e38;
  --demo-accent: #a05274;
  --demo-user-message: #f6e8ef;
}

html.jy-lmh-custom #top-bar,
html.jy-lmh-custom #chat,
html.jy-lmh-custom #WorldInfo,
html.jy-lmh-custom #PersonaManagement {
  color: var(--demo-text) !important;
  background-color: var(--demo-panel) !important;
}

html.jy-lmh-custom #chat .mes[is_user="true"] .mes_block {
  color: var(--demo-text) !important;
  background-color: var(--demo-user-message) !important;
}

html.jy-lmh-custom #send_textarea,
html.jy-lmh-custom #WorldInfo .text_pole {
  color: var(--demo-text) !important;
  background-color: var(--demo-panel) !important;
  border-color: var(--demo-accent) !important;
}

html.jy-lmh-custom #user_avatar_block .avatar-container.selected,
html.jy-lmh-custom #rm_print_characters_block .character_select {
  border-color: var(--demo-accent) !important;
}
```

如果你选择的是“使用酒馆原配色”，上例的 `html.jy-lmh-custom` 前缀不会匹配；可先删掉此前缀并测试。尽量只在确实被酒馆主题覆盖时使用 `!important`。

## 调色顺序

1. 先在插件设置中选一个浅色或深色预设，确认整体明暗、文字可读性和强调色。
2. 进入自定义 CSS，只追加一个区域的规则，例如先改输入框，再改世界书。
3. 保存并检查目标位置；若完全没有变化，先确认选择器拼写、当前页面是否包含该区域，以及客户端是否缓存了旧 CSS。
4. 只改玩家消息时保留 `[is_user="true"]` 条件；想同时调整角色消息时，另写一条不带这个条件的 `.mes_block` 规则。
5. 如果酒馆升级或更换用户端后选择器失效，重新核对当前版本的页面结构，不要直接堆叠更多覆盖规则。

## 版本与核验

选择器依据 SillyTavern 固定源码版本 `06bde939fb1e9c4c8d8641d810f0a916b5bce127` 核对。该版本的官方源码：

- [SillyTavern 页面结构（public/index.html）](https://github.com/SillyTavern/SillyTavern/blob/06bde939fb1e9c4c8d8641d810f0a916b5bce127/public/index.html)
- [Persona 列表脚本（personas.js）](https://github.com/SillyTavern/SillyTavern/blob/06bde939fb1e9c4c8d8641d810f0a916b5bce127/public/scripts/personas.js)
- [世界书脚本（world-info.js）](https://github.com/SillyTavern/SillyTavern/blob/06bde939fb1e9c4c8d8641d810f0a916b5bce127/public/scripts/world-info.js)

分支、版本和第三方用户端可能改过页面结构。如果某条规则不起作用，先对照你当前页面的实际元素；相邻版本不一定保留相同的 ID、类名或选中状态类。
