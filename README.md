# 菜单

无需登录即可浏览、点菜，也可提交新增/修改/删除，由厨师审核后发布。点击菜品进入详情，编辑和删除位于详情页。

已有 15 道菜的低多边形模型。打开详情页可拖动旋转，用滚轮或双指缩放，点 **复位** 恢复视角。模型加载失败时显示透明预览，可点 **重试 3D**。新菜未配模型时沿用原图。模型仅示意摆盘，实际原料以菜谱为准。

Three.js 仅在进入有模型的菜品详情页时加载。改名后同步更新 [菜名映射](src/main/resources/static/assets/dish-models.js)。部署时直接使用 [模型库](src/main/resources/static/assets/models) 中的 GLB 和同名 WebP，无需安装前端依赖。

建模工具位于 `tools/dish-3d`。先执行 `npm ci`，再用 `npm run models` 重建 14 款新模型，或用 `npm run models -- cola-wings` 单独生成。原有的红酒炖牛肉模型保持不变。更换模型后需同步更新透明预览。升级 Three.js 时执行 `npm run build`。

点击菜品旁的 **+** 即可加入厨师共用的待采购清单，重复添加不会重复点菜。访客可查看原料和做法；厨师负责采购勾选、移除菜品和直接保存修改。清单自动刷新，审核页需登录。

电脑端两列、手机端一列。手机上滑时，顶部田野插画暂停，收成一条显示当前分类的花枝。切换到待采购、审核和详情页时，分别能看到食材落篮、铅笔书写和掀盖上菜。开启系统“减少动态效果”后，插画保持静止。

菜单可按主食、前菜、主菜、配菜、汤、水果筛选；更多标签按类型、营养、做法、饮食特点分组，厨师可补充分类和标签。

厨师可在菜单顶部开启排序，拖动菜品旁的把手后保存，或撤销恢复。保存的顺序对所有人生效；新菜品排在末尾。备注编辑框已加高，电脑端与其他字段并排显示。

图片支持 JPG / PNG（≤ 5 MB），透明 PNG 保留透明背景和半透明边缘；视频栏可粘贴链接或整段分享文案，自动提取其中的网址。

- 菜单：https://menu.yaozher.com/
- 待采购：https://menu.yaozher.com/shopping
- 厨师审核：https://menu.yaozher.com/chef
- 厨师登录：https://menu.yaozher.com/chef/login
- 默认用户名：`chef`，升级后沿用原密码。

## 启动与停止

需要 Java 21、Node.js 22+；构建源码还需要 Maven。

双击桌面 Work 中的 **启动菜单网站.cmd** / **停止菜单网站.cmd**，或运行项目中的 `start-menu.cmd` / `stop-menu.cmd`。

一键启动会等本地服务就绪后打开 `http://127.0.0.1:34455/`。加 `-NoBrowser` 可仅启动服务。

首次设置密码后由 Windows 加密保存。也可通过 `MENU_CHEF_PASSWORD` 配置密码。重设密码：`powershell -ExecutionPolicy Bypass -File .\start-desktop.ps1 -ResetPassword`。

## 备菜备注

使用编辑器的 **•**、**//** 按钮，或直接输入：

```text
• 鸡蛋 2 个
• 番茄 1 个
// 鸡蛋打散，热锅炒熟
// 加入番茄翻炒
少盐
```

圆点行是材料，`//` 行是步骤，其他行是普通备注。待采购按菜品列出材料，可连续打勾，展开“做法”备菜。勾选立即更新，保存失败时提示并回滚；修改原料后同步更新，未变动原料保留勾选。

## 本机开发与发布

在开发工作区执行一次以下 PowerShell 命令，启用本机开发模式。标记和测试数据均由 Git 忽略。

~~~powershell
New-Item -ItemType Directory -Path .\data\development -Force
New-Item -ItemType File -Path .\data\development\enabled -Force
.\start-menu.cmd
~~~

若在同一台电脑维护生产站，请让开发工作区保持在支持该标记的分支，使用单独目录运行发布版本。

开发模式使用前端 http://127.0.0.1:34456/ 和后端 127.0.0.1:12234，拒绝公网域名及带 Cloudflare 标头的请求。请勿将开发端口配置到隧道。开发库为 `data/development/menu-dev.mv.db`，厨师密码单独加密保存，也可用环境变量 `MENU_DEV_CHEF_PASSWORD`。开发会话名为 `MENU_DEV_SESSION`。修改代码后，停止开发实例，重新构建并启动。

在 `dev` 上按独立改动提交并推送。测试通过后再合并至 `main`，按选定的提交构建和发布。发布前离线备份正式数据库，保留旧版程序，发布后检查菜单、登录和模型。切换程序版本时保留生产配置、密码和数据。

## 从离线备份刷新测试库

在启用了开发模式的工作区，将离线备份根目录的绝对路径写入 `data/development/mirror-source.txt`，使用 UTF-8 无 BOM，文件只占一行。根目录名为 `backups`，每份已完成的备份单独放在它的一级子目录下，文件名为 `menu.mv.db`。可附带同目录 `menu.mv.db.sha256` 或 `confirmed.txt`，首项为 SHA-256 值。

- 开发进程每次冷启动，按数据库文件的修改时间取最新一份。先复制到测试目录并校验，再打开临时副本核对表结构。只读取离线备份，不连接运行中的正式库。备份之后的变动需等下一份快照。
- 新镜像保留备份中的审核、采购、菜品和图片。在临时库内按菜名匹配 `tools/dev-media`，只补缺少的图片和空视频链接。补图是 AI 生成的示意图，参考做法已在视频按钮标明。已有媒体、时间和版本保持原值。
- **重启会重置本地测试改动。** 成功时旧测试库保留一代，文件名为 `menu-dev.previous.mv.db`。备份缺失、校验失败或补充失败会停止启动并保留旧库。要停用自动刷新，请在开发站关闭后移走本机的 `mirror-source.txt`。
- 此目录包含来自正式站的数据，仅供本机测试。不要把任何数据库、备份、密钥或本机配置提交到 Git。

## 部署与数据

`menu.yaozher.com → cloudflared → 127.0.0.1:34455 前端 → 127.0.0.1:12233 后端`。Cloudflare 的 Service URL 使用 `http://127.0.0.1:34455`。

数据库位于 `data/menu.mv.db`，备份前先停止网站。运行 `mvn package` 构建并测试后端，`node --test *.test.mjs` 验证前端输入和代理。更多验证记录见 [VERIFICATION.md](VERIFICATION.md)。
