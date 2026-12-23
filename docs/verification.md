# 实测记录

Windows PowerShell，Node v24.24.0。手动通过 Get-Command lceda-pro,easyeda-pro 和注册表核对。D:/lceda-pro/lceda-pro.exe 签名 Valid，JLCEDA Pro 4.1.97.04b092ac，构建 v41.2.1-jlc-sa-win-x64.6。以下为实际命令摘录，Node 捕获输出。

~~~
lceda-pro --help
lceda-pro doctor
lceda-pro open --help
lceda-pro invoke --help
lceda-pro session close --help
lceda-pro doc api --class-name SCH_ManufactureData --method-name getNetlistFile
lceda-pro doc api --class-name SCH_Netlist --method-name getNetlist
lceda-pro doc format --class-name TPadNetWire
lceda-pro doc format --class-name TMPcbComponent
lceda-pro doc format --class-name TPcbAttr
lceda-pro doc format --class-name TMSchComponent
lceda-pro doc format --class-name TSchAttr
lceda-pro doc format --class-name TMDevice
~~~

doctor 首次 connected 和 versionMatch 均为 true。无 mode query。node .local/trial.cjs 在副本调用 open --path <索引> --headless、invoke --session <返回ID> --code <探测代码>、session close --session <返回ID> --destroy。运行时 4.1.97 半离线。图页列表曾返回 undefined，指定 UUID 后导出报 undefined.text，重试旧接口时图页打开检查失败。未获得可靠 CLI 网表，实际通过文件接口。

[官方数据固定版本](https://github.com/easyeda/easyeda-eprj3-format/tree/211ebee8cb269a7c7b05950e4f9f1d443b293859/example/eprj3-example)。本机 .local/example 已保留工程数据，开源包不含第三方工程。独立复现请将上述工程置于 .local/example/eprj3-example，复制完整目录为 .local/changed。只在副本 pcb/PCB1.epcb2 把首个 "padNet":"VCC" 换为 "padNet":"TEST_VCC"。本机用 node .local/change.cjs 完成。重跑换输出目录。

~~~powershell
node --test test/review.test.cjs
node review.cjs examples/base/demo.eprj3 examples/next/demo.eprj3 out/showcase
$a='.local/example/eprj3-example/eprj3-example.eprj3'
node review.cjs $a .local/changed/eprj3-example.eprj3 out/official
node review.cjs $a $a out/same
~~~

6/6 测试通过。自建样例 5 项差异、0 待核实。官方示例每版 3 页原理图 12 条位号、1 块 PCB 12 条位号、24 个网络映射。受控副本只报 PCB C1 焊盘 2 的网络变更，pcb/PCB1.epcb2 第 357 行。自身比较 0 项差异。两次均提示 18 条无确定位号记录，每版 9 条。未验证副本电气有效性、生产项目真实历史改版、其他客户端版本或跨机运行。
