/* Prompt generator for the Claude fixed-exit guide. Runs only in this page; no data is uploaded or stored. */
(() => {
  'use strict';
  const root = document.querySelector('.guard-guide');
  if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  let mode = '';
  const installPrompt = `请使用 $skill-installer，审查并安装本站提供的第三方 Windows 技能 claude-windows-privacy-guard（1.3.0，快照 cf7e6ed）：${new URL("/assets/downloads/claude-privacy-guard-1.3.0-cf7e6ed.zip", location.href).href}。先核验 SHA256：04271a2188e93f38484c929f3731ac7f7619f64046a3e9fcc608a93f1fce9eaf。完整保留所有原始文件及声明，不修改包内内容；校验不一致就停止。

1. 先读 README、SKILL.md 和安装说明，确认当前支持的用户技能目录及已有同名目录。保留私人配置，不强行覆盖，也不照搬其他电脑的路径。
2. 保留 scripts、references、agents 等配套文件，不要只下载 SKILL.md。缺少 Git 或 Python 时说明缺少什么，不从第三方下载站获取程序。
3. 这一步只下载并安装技能，不清理登录、不关闭应用、不改变代理或防火墙。
4. 确认能识别 $claude-windows-privacy-guard；必要时提示我开新对话或重启 Codex。最后报告安装路径与检查结果，不输出凭据。`;
  const cleanPrompt = `使用 $claude-windows-privacy-guard，在 Windows 上清理这台电脑里 Claude / Anthropic 的本地使用残留。即使我现在已有账号，也要先盘点再逐项处理。

先只读发现实际安装与所有相关配置，完整列出要处理的具体文件、子目录、浏览器配置和 Windows 凭据条目名称，并说明每一项的用途、删除影响及是否含未同步内容。我确认一项，你再处理这一项；未确认的项目一律不动，不要批量删除。

范围：
1. 当前 Windows 用户根目录下的 .claude 及实际重定向目录。区分 Claude Code 的历史会话、缓存、登录记录、规则、记忆、技能、MCP 与设置；涉及工作资料先列清楚，不把它们当垃圾直接删。
2. Claude 桌面软件的真实应用数据目录；分别识别普通安装、MSIX / Store 安装和重定向的 AppData。盘点本地登录、Cookie、站点存储、缓存、日志及历史会话。
3. 实际使用的各浏览器及配置文件中，Claude / Anthropic 相关域名的 Cookie、站点存储、历史、缓存、已保存登录和恢复页面记录；不碰无关站点、通用 Google / Apple / Microsoft 登录、书签和下载文件。
4. 如果 Windows 凭据管理器里存在能明确归属 Claude / Anthropic 的条目，列出条目名称和用途，由我逐项确认；不要显示、解密或导出密码、Cookie、Token。不要写或执行 macOS 钥匙串命令。

清理前先让我保存未提交、未同步的工作，正常退出所有浏览器及 Claude 相关程序（包括 Claude Code），并确认相关后台进程已经结束；不要强杀尚未保存的进程。处理目录前验证绝对路径、边界和重解析点。只用已验证的原生或兼容方式；格式未知、文件被锁或无法证明归属时保留并报告，不删除整个共享数据库或浏览器目录。
保留现有 IP 限制、代理凭据和网络保护。逐项清理后复查记录及数据库完整性，并确认无关数据保留、没有敏感临时副本。说明哪些已清、哪些保留；不宣称删除云端记录、重置硬件指纹或保证账号不受限制。`;
  const scanPrompt = `使用 $claude-windows-privacy-guard，只读检查这台 Windows 电脑是否有 Claude / Anthropic 本地残留。检查实际安装、用户根目录 .claude、桌面应用数据、浏览器各配置和能明确归属的 Windows 凭据条目；不读取或输出认证值。
我认为这台电脑没有用过这些产品。如果确认没有相关记录，直接报告无需清理，接着准备固定出口保护；如果发现记录，完整列出具体项目和影响，等我逐项同意后再处理，不要自动删除。不要为了检查而启动登录、清空浏览器或修改网络。`;
  function ipList() {
    const text = $('#guard-ips').value.trim();
    if (!text) return {ips:[],error:"填写你自己的固定公网 IP 后，才能复制部署提示词。"};
    const values = [...new Set(text.split(/[\s,，;；]+/).filter(Boolean))];
    const valid = ip => {
      if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
        const parts=ip.split('.');
        if (!parts.every(x => Number(x) <= 255 && String(Number(x)) === x)) return false;
        const [a,b,c]=parts.map(Number);
        return !(a===0 || a===10 || a===127 || a>=224 || (a===100&&b>=64&&b<=127) || (a===169&&b===254) || (a===172&&b>=16&&b<=31) || (a===192&&b===168) || (a===192&&b===0) || (a===198&&[18,19].includes(b)) || (a===198&&b===51&&c===100) || (a===203&&b===0&&c===113));
      }
      if (!ip.includes(':') || /[^0-9a-f:]/i.test(ip)) return false;
      try { const normalized=new URL('http://[' + ip + ']/').hostname;return /^\[[23][0-9a-f]{3}:/i.test(normalized) && !normalized.startsWith('[2001:db8:'); } catch (_) { return false; }
    };
    if (values.length > 8 || !values.every(valid)) return {ips:[],error:"请填写有效的公网 IPv4 或 IPv6 地址，最多 8 个；不接受内网、回环或文档示例地址，也不要填地区名、端口或密码。"};
    return {ips:values,error:''};
  }
  function deploymentPrompt(ips) {
    return `使用 $claude-windows-privacy-guard，为这台 Windows 电脑实际部署并验证 Claude 指定出口保护。

允许的固定公网 IP（精确白名单）：${ips.join('、')}。
本次清理路线：${mode === 'clean' ? "此电脑用过 Claude / Anthropic；先完成我逐项确认的本地残留清理，未完成的项目如实列出，不擅自扩大删除。" : "此电脑未使用过；先只读盘点，无残留则跳过删除；若发现记录，改为列出项目等我逐项确认。"}

请阅读 references/replication.md、references/exit-protection.md 和 references/startup-prevention.md。1.3.0 的 backend/ 提供实验性的可构建网关、WFP、DNS、桌面及隔离浏览器组件，detector/ 面板只观察已有部署；没有完整跨电脑安装器，也未附第三方运行时。先发现实际安装、当前代理和已有保护，列出改动及恢复方法。构建成功或生成配置不等于部署完成；需要管理员权限时走正常系统授权。

要求：
1. Claude 桌面应用和浏览器里的 Claude / Anthropic 相关流量，只能进入固定专用通道。实际公网出口通过同一通道探测，并精确匹配上面的 IP；地区相同但 IP 不同也拒绝。不要引用共享自动选节点组，不允许 DIRECT、任意其他代理或其他出口回退。
2. 放行前校验，运行时持续复查。探测超时、返回无效、IP 不符、上游失效、主动锁定时，立即拒绝新的受保护连接并撤销已有转发；过期状态和旧成功报告不能继续放行。说明实际探测周期和检测窗口，不承诺逐包零延迟发现变化。
3. 对当前 Claude 包 / EXE 做实际进程级限制（如经审查的 WFP 方案），只允许指定本地网关；验证外部 IPv4 / IPv6、UDP / QUIC、直连、共享代理和内部核心端口不能绕过。只有代理启动参数不算保护完成。
4. 浏览器核对 claude.ai、claude.com、anthropic.com、claude.app、claudeusercontent.com、claudemcpcontent.com 及当前所需域名，按精确根和点分隔子域匹配，不能误拦相似域名。受保护路由无直连回退；核实浏览器实际接受策略，按覆盖情况检查 QUIC / WebRTC 和 DNS 路径。普通网站保留原有路由。必要时使用独立的受保护浏览器配置，不清除其他网站会话。
5. 对照当前包版本和真实主进程参数，避免 Electron 复用没有保护参数的旧进程；先让我保存工作并正常退出，不强杀。软件更新后规则 / 版本不匹配就拒绝安全启动，重新审查和验收后才更新登记。
6. 用无账号请求或隔离配置验证允许出口成功、错误出口失败、网关故障失败、已有连接撤销、目标身份绕过被拒绝、普通网络仍可用。恢复测试时的临时改动，保留我原有的主动锁定。不要登录我的账号或替我发消息。

结束时给出实际配置位置、保护范围、当前出口、检测周期、逐项实测结果和未覆盖项。不要把端口监听、预检成功或网页打开当成完整验收；缺少能力时保持限制并明确报告。全部验收通过以后，再创建安全联网启动方式。`;
  }
  function verificationPrompt(ips) {
    return `使用 $claude-windows-privacy-guard，对本机已部署的 Claude 固定出口保护做独立验收。允许的公网 IP 是：${ips.join('、')}。
先保存原状态，不自动登录账号。用无认证请求、隔离浏览器或目标进程身份核对：
1. 指定通道实测出口精确匹配，Claude 受保护请求能成功。
2. 错误 IP、主动锁定、探测失败和网关中断均拒绝新连接，已有转发也被关闭。
3. Claude 当前包 / EXE 尝试直连、其他本地代理和内部核心端口均不能绕过，IPv6 / UDP / QUIC 路径按设计受限。
4. 浏览器的相关域名实际走专用路由，没有 DIRECT 回退；普通网站仍遵循原有路由。
5. 当前软件版本、保护登记和主进程参数一致，安全入口没有复用错误的旧进程。
记录每项的测试方法、实际结果、范围与缺口。测试后恢复临时改动，不解除我原有锁定。辅助预检通过不能替代上述验收，未测项目明确标为未验证。`;
  }
  function launcherPrompt(ips) {
    return `使用 $claude-windows-privacy-guard，在本机已部署且独立验收通过的保护基础上，生成持久的安全联网启动方式。
允许的固定公网 IP：${ips.join('、')}。先复核当前状态，不用历史报告或网页中的勾选代替本机验收。

请创建桌面快捷方式「Claude 安全联网」和「Claude 浏览器安全联网」，连接本机真实、已验收的网关与保护规则，不照搬别人的端口、包路径或凭据。
每次启动先检查当前安装包版本、规则覆盖、专用网关身份、实时出口和主动锁定状态；任一检查失败就拒绝联网并显示原因。版本不一致时保持离线，完成维护与重新验收后才更新登记。
桌面入口需检查并避免复用错误代理参数的旧主进程，让我先保存工作并正常退出；浏览器入口必须使用已验证有效的受保护策略或专用配置。启动后持续出口限制仍由保护服务维持，不能只测一次 IP 就放行到底。
启动器和必要后台服务使用稳定的本机目录，按 Windows 支持的方式配置开机或登录启动，后台窗口隐藏；给出入口位置、实际动作、故障提示、维护办法及可控的卸载 / 回滚说明。不要通过关闭防火墙或开放直连来让应用能打开。
实际测试两个快捷方式的成功和拒绝情形；没有独立验收通过就不要宣称「安全联网已完成」，也不要创建会绕开保护的普通启动替代品。`;
  }
  function updatePrompts() {
    const {ips,error} = ipList();
    const ready = !!mode && !error;
    $('#guard-install-prompt').value = installPrompt;
    $('[data-guard-copy="guard-install-prompt"]').disabled = false;
    $('#guard-clean-prompt').value = mode === 'skip' ? scanPrompt : cleanPrompt;
    $('#guard-clean-heading').textContent = mode === 'skip' ? "只读盘点提示词" : "逐项确认清理提示词";
    $('#guard-clean-copy').textContent = mode === 'skip' ? "复制只读盘点提示词" : "复制清理提示词";
    if ($('#guard-mode-summary')) $('#guard-mode-summary').textContent = mode === 'clean' ? "路线 1 · 用过，逐项确认清理" : mode === 'skip' ? "路线 2 · 未用过，先只读盘点" : "尚未选择路线";
    $('#guard-ip-status').textContent = !error ? `已填写 ${ips.length} 个地址；这里只检查格式，实际出口由本机验证。` : error;
    $('#guard-ip-status').classList.toggle('guard-error',!!$('#guard-ips').value.trim() && !!error);
    $('#guard-ips').setAttribute('aria-invalid',String(!!$('#guard-ips').value.trim() && !!error));
    const missing = !mode ? "先回第 1 步选择本机使用情况。" : error;
    for (const [type,make] of [['deploy',deploymentPrompt],['verify',verificationPrompt],['launch',launcherPrompt]]) {
      $(`#guard-${type}-prompt`).value = ready ? make(ips) : `生成提示词前：${missing}`;
      $(`[data-guard-copy="guard-${type}-prompt"]`).disabled = !ready || (type === 'launch' && !$('#guard-verified').checked);
      $(`#guard-${type}-hint`).textContent = !ready ? missing : type === 'launch' && !$('#guard-verified').checked ? "本机验收通过并勾选确认后，再复制启动方式提示词。" : "填写的 IP 仅在本页生成提示词，不上传，也不保存在阅读记录中。";
    }
    $('#guard-clean-copy').disabled = !mode;
  }
  $$('input[name="guard-mode"]').forEach(radio => {
    radio.checked = false;
    radio.addEventListener('change',() => {
      mode = radio.value;
      $('#guard-verified').checked = false;
      $('#guard-route-status').textContent = '';
      updatePrompts();
    });
  });
  $('#guard-ips').addEventListener('input',() => { $('#guard-verified').checked=false; updatePrompts(); });
  $('#guard-verified').addEventListener('change',updatePrompts);
  $$('[data-guard-copy]').forEach(button => button.addEventListener('click',async()=> {
    const text = document.getElementById(button.dataset.guardCopy);
    const status = document.getElementById('guard-status');
    try { if (!navigator.clipboard?.writeText) throw new Error();await navigator.clipboard.writeText(text.value);status.textContent="已复制，可以粘贴到本机 Codex。"; }
    catch (_) { text.focus();text.select();status.textContent="自动复制不可用，已选中提示词，请手动复制。"; }
    window.siteToast && window.siteToast(status.textContent);
  }));
  updatePrompts();
})();
