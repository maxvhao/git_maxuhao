# 缪斯计划

## 当前阶段

时间轴主页面低保真交互原型，版本 `v0.1`。不包含后端、数据库和用户登录，演示数据保存在浏览器 `localStorage`。

## 打开原型

直接打开：`C:\git_codex\muse-plan\prototype\index.html`

也可以启动静态服务器：

```bash
python -m http.server 5500 --directory prototype
```

然后访问 `http://127.0.0.1:5500`。

## 已实现交互

- 24 小时垂直时间轴
- 日期切换与回到今天
- 空白时间点单击新增记录
- 空白时间范围拖动新增记录
- 拖动已有记录调整时间
- 饮食、运动、体重、日记四类记录
- 编辑与删除记录
- 饮食热量和三大营养素汇总
- 运动时长、最近体重、日记数量汇总
- 桌面端和手机端响应式布局

## 文件结构

```text
muse-plan/
├── README.md
└── prototype/
    ├── index.html
    ├── styles.css
    └── app.js
```

## 修改入口

- `styles.css` 顶部 CSS 变量：颜色和尺寸
- `index.html`：页面区块和表单字段
- `app.js` 的 `createSampleEntries()`：示例数据
- `app.js` 的 `TYPE_META`：记录类型、图标和颜色
- `app.js` 的 `NUTRITION_TARGETS`：营养目标

## 当前限制

- 数据仅保存在当前浏览器。
- 不支持跨午夜时间范围。
- 时间粒度为 15 分钟。
- 不包含真实用户、权限和生产数据库。
- 不是最终生产代码。

## 下一阶段

原型确认后再搭建 Vue 3 项目，并根据确认后的交互设计 PostgreSQL 表和 FastAPI 接口。
