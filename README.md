# 嘉立创EDA工程变更审查助手

独立参赛原型，非官方产品。帮助硬件团队在改版交付前核对元件增删、BOM 关键属性和焊盘网络，通过原始行证据和待核实清单减少漏审，输出 JSON 和交互式离线报告。

## 快速开始

使用 Node.js 22+，实测 24.24.0。无需安装包、联网、登录或密钥。双击 docs/demo.html 看演示。项目根目录执行

~~~powershell
node --test test/review.test.cjs
node review.cjs examples/base/demo.eprj3 examples/next/demo.eprj3 out/demo01
~~~

打开 out/demo01/report.html。依次替换输入为基线与改版 .eprj3 索引路径，保留完整目录结构。每次指定新输出目录。退出码 0 表示写完，1 表示失败。自建解析夹具可用 node examples/build.cjs 重建，未验证在编辑器独立打开。预期 R2 删除、R3 新增、R1 的 Value、Note 和焊盘 1 网络改变。点击值展开证据，勾选仅当前页有效。

## 方法与范围

参照 [CLI Skill](https://github.com/easyeda/easyeda-cli-skill)、[官方格式](https://github.com/easyeda/easyeda-eprj3-format) 和本机 doc format。采用离线 folder 工程接口，无 GPT 调用。读取普通原理图和 PCB 主文档 COMPONENT 与 ATTR，分别列实例 attrs 和 DEVICE META.attributes。物料分类按字段名，不计算最终生效值、变体或采购数量。

diff.json 的 baseline/revision 保存文件 SHA-256、文档、parts 快照与 gaps。changes 按类型、原理图或 PCB UUID、位号匹配。field 为属性或焊盘号，before/after 含 value、ev.loc 行号、ev.raw 原文。新增删除一边为 null。改位号或重建文档可能表现为删增，重复位号拒绝。图板分列，数量勿相加。

单侧缺值进入 unknown，双侧均未记录的字段不可见。无变化仅指已覆盖范围。无位号对象跳过并提示。仅比较 PCB PAD_NET 同号焊盘的非空网名，不推断原理图拓扑、物理通断或完整焊盘覆盖。未处理仿真、拼板、增量历史、旧版工程，不能替代 ERC、DRC 和人工签审。

## 贡献与发布

采用 MIT。只用可信输入，贡献时附脱敏夹具、版本与测试。不要发布 .local、out、客户工程或真实报告。正式发布前确认署名和赛事许可要求。实测见 docs/verification.md。
#嘉立创EDA AI生态热身赛