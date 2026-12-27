# 云团夜航

根目录保留原有 v1.3.0 微信小游戏，启动与测试见[运行说明](运行说明.md)。在根目录运行 `npm test` 可执行该工程的测试。

## 体验历史原型

在仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1 --directory game`，浏览器打开 http://127.0.0.1:8000/ 。推荐选择「霓虹跃迁」和「三轨公路」。微信开发者工具可单独导入 game 目录。仓库不包含 Insomnia 商业录音，依赖它的关卡无法完整试听。

| 分支 | game 目录 | 设计差异 |
| --- | --- | --- |
| main | v51-restored | 独立四步预览、轨迹连线和判定线 |
| develop | v52 | 尝试将预览融入判定区域，供对照测试 |

## 查看迭代

[版本索引](HISTORY.md)记录 53 个快照。可下载仓库并打开 History.html 逐页查看。完整克隆后，使用 Git 和 Python 3.9 以上版本运行 `python preview.py`，打开 http://127.0.0.1:8765/ 逐版试玩。仅下载 GitHub 源码 ZIP 无法使用 Git 历史回放。

这些原型由 GPT / Codex 辅助开发，提交按历史压缩包重建，时间为归档时间。V12 缺少完整快照。v52 是曾撤回的实验，v51-restored 恢复了 v51。原有 v1.3.0 标签独立保留。使用 `git diff main origin/develop -- game` 比较两种预览。
