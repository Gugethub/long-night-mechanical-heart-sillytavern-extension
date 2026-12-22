# 长夜&机械之心插件

SillyTavern 扩展测试版（v1.1.0-beta.1）

Git 安装地址：
https://github.com/Gugethub/long-night-mechanical-heart-sillytavern-extension.git

## 功能

- 将 SillyTavern 原生消息编号（如 #0）移到角色名后，保留酒馆自身的编号与重渲染逻辑。
- 对明确识别为 SillyTavern 同源角色头像缩略图的图片，改为读取角色原图；原图无法读取时自动退回缩略图。

头像范围：只处理 `/thumbnail?type=avatar&file=…` 形式的同源角色缩略图。persona 头像、默认头像、外链或其他自定义头像不改动；群聊中的标准角色头像也会处理。

## 安装

在 SillyTavern 扩展管理器的 Git 安装输入框中粘贴上面的 Git 安装地址。安装后启用“长夜&机械之心插件”；如果扩展列表未刷新，请重启 SillyTavern。

也可以手动下载仓库，并把扩展文件夹放进 SillyTavern 用户数据目录下的 `extensions` 文件夹。

要让 #0 后面的线跟在编号后，请继续使用更新后的 ✧5 CSS；头像原图功能不需要额外 CSS。头像布局尺寸仍由现有 CSS 控制，但读取原图会比缩略图多用一些网络流量。

## 卸载

在扩展管理器停用并删除该扩展文件夹；如果曾使用 ✧5 CSS 的编号样式，也可恢复此前备份。
