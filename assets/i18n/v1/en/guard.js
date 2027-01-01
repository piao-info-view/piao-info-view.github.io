/* Prompt generator for the Claude fixed-exit guide. Runs only in this page; no data is uploaded or stored. */
(() => {
  'use strict';
  const root = document.querySelector('.guard-guide');
  if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  let mode = '';
  const installPrompt = `Use $skill-installer to review and install the third-party Windows skill claude-windows-privacy-guard from this site’s archive (1.3.0, snapshot cf7e6ed): ${new URL("/assets/downloads/claude-privacy-guard-1.3.0-cf7e6ed.zip", location.href).href}. Verify SHA256: 04271a2188e93f38484c929f3731ac7f7619f64046a3e9fcc608a93f1fce9eaf. Keep every original file unchanged, including notices. Stop if the hash does not match.

1. Read README, SKILL.md and installation instructions. Check the supported user skill directory and any existing directory with the same name. Preserve private configuration; do not overwrite it or copy another computer's paths.
2. Keep scripts, references, agents and other supporting files; do not download only SKILL.md. Report missing Git or Python and do not obtain programs from third-party download sites.
3. Only download and install the skill in this step. Do not clear logins, close applications or change proxies or firewall rules.
4. Confirm that $claude-windows-privacy-guard is recognized. If necessary, ask me to start a new conversation or restart Codex. Report the installation path and checks without exposing credentials.`;
  const cleanPrompt = `Use $claude-windows-privacy-guard to clean up Claude / Anthropic's local usage residue on this computer on Windows. Even if I already have an account, I still have to take stock first and then deal with it one by one.

First read-only discovers the actual installation and all related configurations, fully listing the specific files, subdirectories, browser configurations, and Windows credential entry names to be processed, and describing the purpose of each item, the impact of deletion, and whether it contains unsynchronized content. I confirm one item, and then you process this item; unconfirmed items will not be moved, and do not delete them in batches.

Scope:
1. .claude and the actual redirect directory in the current Windows user root directory. Distinguish Claude Code's historical sessions, cache, login records, rules, memories, skills, MCP and settings; clearly list work-related materials first; do not treat them as junk and delete them directly.
2. The real application data directory of Claude desktop software; identify the AppData of normal installation, MSIX/Store installation and redirection respectively. Inventory local logins, cookies, site storage, cache, logs and historical sessions.
3. Among the actual browsers and configuration files used, cookies, site storage, history, cache, saved login and restored page records of Claude / Anthropic related domain names; do not touch irrelevant sites, general Google / Apple / Microsoft login, bookmarks and downloaded files.
4. If there is an entry in the Windows Credential Manager that can clearly belong to Claude / Anthropic, list the entry name and purpose, and let me confirm each item; do not display, decrypt or export passwords, cookies, and tokens. Do not write or execute macOS keychain commands.

Before cleaning, let me save unsubmitted and unsynchronized work, exit all browsers and Claude-related programs (including Claude Code) normally, and confirm that the relevant background processes have ended; do not forcefully kill unsaved processes. Verify absolute paths, boundaries and reparse points before processing directories. Only use verified native or compatible methods; retain and report when the format is unknown, the file is locked, or the ownership cannot be proven, and the entire shared database or browser directory will not be deleted.
Preserve existing IP restrictions, proxy credentials, and network protection. Review records and database integrity after item-by-item cleaning, and confirm that irrelevant data is retained and there are no sensitive temporary copies. Explain what has been cleared and what is retained; it does not claim to delete cloud records, reset hardware fingerprints, or ensure that the account is not restricted.`;
  const scanPrompt = `Use $claude-windows-privacy-guard, read-only to check this Windows computer for local remnants of Claude / Anthropic. Checks the actual installation, user root .claude, desktop application data, browser configurations, and clearly attributable Windows credential entries; does not read or output authentication values.
I don't think this computer has been used with these products. If it is confirmed that there are no relevant records, report it directly without cleaning, and then prepare to fix the export protection; if records are found, list the specific items and impacts in full, wait for my agreement one by one before processing, and do not delete them automatically. Do not initiate a login, clear the browser, or modify the network just to check.`;
  function ipList() {
    const text = $('#guard-ips').value.trim();
    if (!text) return {ips:[],error:"Only after filling in your own fixed public network IP can you copy the deployment prompt word."};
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
    if (values.length > 8 || !values.every(valid)) return {ips:[],error:"Please fill in a valid public IPv4 or IPv6 address, up to 8 addresses; intranet, loopback or document example addresses are not accepted, and do not fill in region name, port or password."};
    return {ips:values,error:''};
  }
  function deploymentPrompt(ips) {
    return `Using $claude-windows-privacy-guard, actually deploy and verify Claude-specified egress protection for this Windows computer.

Allowed fixed public IPs (accurate whitelist):${ips.join('、')}.
This cleaning route:${mode === 'clean' ? "This computer has been used by Claude / Anthropic; first complete the local residual cleanup that I confirmed one by one. The unfinished items are listed truthfully and no expansion or deletion is allowed without authorization." : "This computer has not been used; only read the inventory first, and skip deletion if there are no residues; if records are found, list the items instead and wait for me to confirm them one by one."}

Read references/replication.md, references/exit-protection.md and references/startup-prevention.md. Version 1.3.0 includes experimental buildable gateway, WFP, DNS, desktop and isolated-browser components in backend/ and a read-only panel in detector/ for an existing deployment. It has no complete cross-computer installer or bundled third-party runtimes. Discover the real installation, current proxy and existing protection, then report proposed changes and rollback. Building or preparing configuration is not deployment. Request any required administrator access through normal system authorization.

Requirements:
1. Claude/Anthropic-related traffic in Claude desktop applications and browsers can only enter fixed dedicated channels. The actual public network exit is detected through the same channel and accurately matches the above IP; even if the region is the same but the IP is different, it will be rejected. Do not reference the shared autoselected node group and do not allow DIRECT, any other proxy, or other exit fallbacks.
2. Verification before release and continuous review during operation. When the detection times out, returns invalid, IP does not match, the upstream fails, or is actively locked, new protected connections will be immediately rejected and existing forwarding will be revoked; expired status and old success reports cannot continue to be released. Explain the actual detection cycle and detection window, and do not promise to detect changes on a packet-by-package basis with zero delay.
3. Make actual process-level restrictions on current Claude packages/EXEs (like the audited WFP solution) to only allow local gateways to be specified; verify that external IPv4/IPv6, UDP/QUIC, direct connect, shared proxy, and internal core ports cannot be bypassed. Only agent startup parameters do not count as protection completion.
4. The browser checks claude.ai, claude.com, anthropic.com, claude.app, claudeusercontent.com, claudemcpcontent.com and the currently required domain name, and separates subdomains based on exact roots and dots to match, and similar domain names cannot be blocked by mistake. No direct fallback for protected routes; verify browsers actually accept policies, check QUIC/WebRTC and DNS paths by coverage. Ordinary websites retain their original routing. Use a separate protected browser configuration when necessary and do not clear other website sessions.
5. Compare the current package version and the real main process parameters to prevent Electron from reusing old processes without protection parameters; first let me save the work and exit normally without killing it. After the software is updated, if the rules/versions do not match, safe boot will be refused, and the registration will be updated after re-examination and acceptance.
6. Use no account request or isolation configuration to verify that the allowed exit is successful, the error exit fails, the gateway fails, the existing connection is revoked, the target identity bypass is denied, and the normal network is still available. Reverting to the temporary changes made during testing, keeping my original active lock. Do not log into my account or send messages on my behalf.

At the end, the actual configuration location, protection range, current exit, detection period, item-by-item actual measurement results and uncovered items are given. Don’t consider port listening, preflight success, or web page opening as complete acceptance; keep limits and clearly report when capabilities are lacking. After all acceptances are passed, create a secure network startup method.`;
  }
  function verificationPrompt(ips) {
    return `Use the $claude-windows-privacy-guard to perform independent acceptance of your deployed Claude fixed egress protection. Allowed public IPs are:${ips.join('、')}.
Save the original status first and do not automatically log in to the account. Check with unauthenticated requests, isolated browser or target process identity:
1. If the measured outlet of the specified channel matches exactly, Claude’s protected request can succeed.
2. Wrong IP, active locking, detection failure and gateway interruption all reject new connections, and existing forwarding is also closed.
3. Claude's current package/EXE attempts to connect directly, other local proxies, and internal core ports cannot be bypassed, and IPv6/UDP/QUIC paths are limited by design.
4. The browser's relevant domain name actually takes a dedicated route without DIRECT fallback; ordinary websites still follow the original route.
5. The current software version, protection registration and main process parameters are consistent, and the security entrance does not reuse the wrong old process.
Document the test method, actual results, scope and gaps for each item. After testing, the temporary changes were restored without releasing my original lock. Passing the auxiliary pre-inspection cannot replace the above-mentioned acceptance, and untested items are clearly marked as unverified.`;
  }
  function launcherPrompt(ips) {
    return `Use $claude-windows-privacy-guard to generate a durable, secure networking startup based on natively deployed and independently accepted protection.
Allowed fixed public IPs:${ips.join('、')}. Review the current status first, and do not use check boxes in historical reports or web pages to replace local acceptance.

Please create desktop shortcuts "Claude Secure Networking" and "Claude Browser Secure Networking" to connect to the real, accepted gateway and protection rules of your machine. Do not copy other people's ports, packet paths or credentials.
Each time it starts, it first checks the current installation package version, rule coverage, dedicated gateway identity, real-time exit and active locking status; if any check fails, it refuses to connect to the Internet and displays the reason. If the versions are inconsistent, stay offline and update the registration only after completing maintenance and re-acceptance.
The desktop portal needs to check and avoid reusing the old main process with wrong proxy parameters, let me save my work first and exit normally; the browser portal must use a protected policy or dedicated configuration that has been verified to be effective. After startup, continuous export restrictions are still maintained by the protection service, and you cannot just test the IP once and then allow it to the end.
The launcher and necessary background services use a stable local directory, configure startup or login startup according to the method supported by Windows, and hide the background window; provide the entry location, actual actions, fault prompts, maintenance methods, and controllable uninstall/rollback instructions. Do not turn off the firewall or open direct connections to allow the application to open.
Actual test both shortcuts for success and rejection; don't declare "Secure Networking Complete" without independent acceptance, and don't create generic boot alternatives that bypass protections.`;
  }
  function updatePrompts() {
    const {ips,error} = ipList();
    const ready = !!mode && !error;
    $('#guard-install-prompt').value = installPrompt;
    $('[data-guard-copy="guard-install-prompt"]').disabled = false;
    $('#guard-clean-prompt').value = mode === 'skip' ? scanPrompt : cleanPrompt;
    $('#guard-clean-heading').textContent = mode === 'skip' ? "Read-only inventory prompt words" : "Confirm cleanup prompt words item by item";
    $('#guard-clean-copy').textContent = mode === 'skip' ? "Copy the read-only inventory prompt word" : "Copy cleanup prompt word";
    if ($('#guard-mode-summary')) $('#guard-mode-summary').textContent = mode === 'clean' ? "Route 1 · Used, confirm and clean item by item" : mode === 'skip' ? "Route 2 · Not used, read-only inventory first" : "No route selected yet";
    $('#guard-ip-status').textContent = !error ? `Filled in ${ips.length} address; only the format is checked here, and the actual export is verified by the machine.` : error;
    $('#guard-ip-status').classList.toggle('guard-error',!!$('#guard-ips').value.trim() && !!error);
    $('#guard-ips').setAttribute('aria-invalid',String(!!$('#guard-ips').value.trim() && !!error));
    const missing = !mode ? "First go back to step 1 to select the usage of this machine." : error;
    for (const [type,make] of [['deploy',deploymentPrompt],['verify',verificationPrompt],['launch',launcherPrompt]]) {
      $(`#guard-${type}-prompt`).value = ready ? make(ips) : `Before generating prompt words:${missing}`;
      $(`[data-guard-copy="guard-${type}-prompt"]`).disabled = !ready || (type === 'launch' && !$('#guard-verified').checked);
      $(`#guard-${type}-hint`).textContent = !ready ? missing : type === 'launch' && !$('#guard-verified').checked ? "After the machine is accepted and checked for confirmation, copy the startup mode prompt word." : "The filled-in IP will only generate prompt words on this page and will not be uploaded or saved in the reading record.";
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
    try { if (!navigator.clipboard?.writeText) throw new Error();await navigator.clipboard.writeText(text.value);status.textContent="Copied and can be pasted into the native Codex."; }
    catch (_) { text.focus();text.select();status.textContent="Automatic copying is not available. The prompt word has been selected. Please copy it manually."; }
    window.siteToast && window.siteToast(status.textContent);
  }));
  updatePrompts();
})();
