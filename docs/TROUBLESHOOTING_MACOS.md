# Troubleshooting: EPERM Error on macOS

## The Problem

You're seeing this error:

```
Error: listen EPERM: operation not permitted 127.0.0.1:3001
```

This means macOS is blocking Node.js from binding to network ports. This is a **security restriction**, not a port conflict.

## Quick Solutions

### Solution 1: Check macOS Firewall (Most Likely)

1. **Open System Settings**

   ```
   System Settings → Network → Firewall
   ```

2. **Check Firewall Status**
   - If Firewall is ON, click "Options..." or "Firewall Options..."
   - Look for "Node" or "node" in the list
   - Make sure it's set to "Allow incoming connections"

3. **If Node is blocked or not listed:**
   - Click the "+" button
   - Navigate to `/usr/local/bin/node` or `/opt/homebrew/bin/node`
   - Add it and set to "Allow"

4. **Restart Terminal** and try again:
   ```bash
   pnpm tauri:dev
   ```

### Solution 2: Check for Security Software

Do you have any of these installed?

- Little Snitch
- Lulu
- Radio Silence
- Any antivirus software

If yes, **temporarily disable** or add Node.js to the whitelist.

### Solution 3: Reset Network Permissions

```bash
# Kill any firewall caches
sudo pfctl -F all

# Restart firewall
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate off
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate on
```

### Solution 4: Try with Sudo (Temporary Workaround)

⚠️ **Not recommended for regular use**, but helpful for testing:

```bash
sudo pnpm tauri:dev
```

If this works, the issue is definitely permissions. Go back to Solution 1.

### Solution 5: Build Production Version (Works Without Dev Server)

If you just want to test the app without fixing permissions:

```bash
# Build production version
pnpm tauri:build

# Run the built app
open src-tauri/target/release/bundle/macos/Vibe\ Machine.app
```

Production builds don't need the dev server, so they bypass this issue!

## Checking Your Node Installation

```bash
# Where is Node?
which node

# Common locations:
# Homebrew (Apple Silicon): /opt/homebrew/bin/node
# Homebrew (Intel): /usr/local/bin/node
# nvm: ~/.nvm/versions/node/vXX.X.X/bin/node
```

## Still Not Working?

### Check System Integrity Protection (SIP)

```bash
csrutil status
```

If it says "disabled", that's unusual and might be related.

### Check Console for Firewall Logs

```bash
log stream --predicate 'process == "socketfilterfw"' --level debug
```

Run this in another terminal, then try `pnpm tauri:dev` and see if firewall is blocking it.

## Alternative: Use Production Mode

If you can't fix permissions, you can develop in production mode:

1. Make your changes
2. Build: `pnpm tauri:build`
3. Run the built app
4. Repeat

It's slower but works without network permissions.

## Common Causes

1. **Corporate laptop** - IT-managed security policies
2. **VPN software** - Some VPNs block local ports
3. **Parental controls** - macOS parental controls can block ports
4. **Previous security software** - Even uninstalled security software can leave rules

## Quick Test

Try running a simple HTTP server to isolate the issue:

```bash
python3 -m http.server 3001
```

If this also gives EPERM, it's definitely a system-wide block on port binding.

---

**Most likely solution**: Check System Settings → Network → Firewall and allow Node.js! 🔥
