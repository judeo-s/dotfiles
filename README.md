# dotfiles

My configs and a small installer so I don't have to set everything up from scratch
on a new computer, VM, or server.

Mostly built around Arch Linux / Arch Linux ARM: Neovim, Zsh + Starship,
Kitty (with Foot still available for Caelestia's terminal actions), and a
Hyprland desktop with Caelestia and HyprQuickPaper. Also includes wallpapers
and matching app themes.

## Complete desktop setup (fresh Arch install)

Follow these steps on a fresh Arch Linux or Arch Linux ARM installation.

### 1. Prepare Arch and graphics

Install a base Arch system with a normal user that has `sudo` access, then
install the tools needed to clone and run the installer:

```bash
sudo pacman -Syu --needed git python
```

Make sure the correct graphics drivers are installed for the machine **before**
starting Hyprland:

- Intel/AMD: install the appropriate `mesa` and Vulkan packages for the GPU.
- NVIDIA: install the appropriate NVIDIA driver packages.
- VirGL VM (for example QEMU/virtio-gpu): ensure 3D acceleration is enabled on
  the host and `mesa` is installed in the guest.

The installer detects VirGL automatically and enables the Caelestia and Kitty
workarounds for it. On physical hardware the workaround stays disabled.

### 2. Clone the repo and run the installer

```bash
git clone https://github.com/judeo-s/dotfiles.git ~/dotfiles
cd ~/dotfiles
bash install.sh
```

`bash install.sh` installs packages, builds hyprKCS, backs up existing configs,
copies the configs into place, and installs Neovim plugins. Expect `sudo`
prompts and some time for AUR/Rust builds.

For a VirGL VM, pass the graphics mode and monitor settings explicitly if you
want a specific resolution (for example my Apple M4 VM):

```bash
bash install.sh --graphics virgl --monitor-mode '1920x1080@60'
```

For physical hardware, use `--graphics native` (and optionally a monitor mode
or scale):

```bash
bash install.sh --graphics native --monitor-scale 1.5
```

Useful installer options:

```bash
# Preview all planned copies without changing anything
bash install.sh --dry-run

# Skip package installation, hyprKCS build, and Neovim plugin install
bash install.sh --config-only --skip-plugins

# Make Zsh the login shell
bash install.sh --set-shell
```

With no `--graphics`/`--monitor-*` options, the installer auto-detects graphics
mode and keeps existing machine settings on repeat installs. `--monitor-mode`
accepts `preferred`, `highrr`, `highres`, or `WIDTHxHEIGHT[@HZ]`.

### 3. What the installer sets up

A normal install performs all of these steps:

1. Installs the packages in `packages/arch.txt`, including Hyprland, UWSM,
   Caelestia, Kitty, Foot, GTK4/libadwaita/gtk4-layer-shell, Qt5Compat,
   jq, Lua, Python Pillow, FFmpeg, audio/network utilities, and build
   dependencies, then installs `pyroclear` into `~/.cargo/bin` with Cargo.
2. Bootstraps `paru` if neither `paru` nor `yay` is available, builds the
   ARM-only Caelestia dependencies (`libcava`, `python-materialyoucolor`) from
   AUR source when needed, and installs `caelestia-shell`.
3. Installs editor language tools from `packages/editor-tools.txt` and npm.
4. Builds hyprKCS from a pinned upstream release into `~/.local/libexec/hyprkcs`,
   with its desktop entry and icon in `~/.local/share/`.
5. Backs up replaced files to `~/.local/share/dotfiles-backups/`.
6. Copies the configs into `~/.config/`, including Hyprland, Caelestia, Kitty,
   Foot, Neovim, and themes.
7. Deploys `config/quickshell/caelestia` and
   `config/quickshell/hyprquickpaper` as partial Quickshell configs so
   sibling Quickshell configs are preserved, including the custom wallpaper
   reveal shader (`.frag` + compiled `.frag.qsb`, 64 dark-edged
   transition styles in round-robin order) and the wallpaper picker.
8. Installs Caelestia templates in `~/.config/caelestia/templates` and links
   `~/.config/starship.toml` to the generated palette in
   `~/.local/state/caelestia/theme/starship.toml`, so the prompt follows theme
   changes.
9. Installs `bin/kitty` to `~/.local/bin/kitty`, plus the `hyprkcs` launcher,
   Lua-to-conf bridge, and `opencode-dynamic-theme`, prepends `~/.local/bin`
   to the Zsh/Bash and Hyprland `PATH`, and copies the shell profiles
   (`.zshrc`, `.zprofile`, `.bashrc`, `.bash_profile`).
10. Copies wallpapers to `~/Pictures/Wallpapers`, sets the default wallpaper
    from `assets/wallpaper.json` (`dedsec-4.jpg`), and restores the saved
    Caelestia color scheme.
11. Writes machine-local settings to `~/.config/caelestia/machine.env` and
    `~/.config/hypr/machine.lua` (graphics workaround and monitor settings).
12. Installs Neovim plugins according to `config/nvim/lazy-lock.json` unless
    `--skip-plugins` is passed.

### 4. Enable optional services

The installer does not enable system-wide services. From a terminal after
installation:

```bash
# Network management for Caelestia's network controls
sudo systemctl enable --now NetworkManager

# Polkit authentication agent for graphical privilege prompts
systemctl --user enable --now hyprpolkitagent.service
```

Skip NetworkManager if this machine already uses another network manager.
PipeWire, WirePlumber, and PipeWire-Pulse are socket-activated by their user
units; after login verify audio with:

```bash
wpctl status
```

### 5. Reboot and log in to Hyprland

Reboot so packages, drivers, services, and user groups are picked up:

```bash
reboot
```

At the TTY login prompt, log in as your normal user. The installed
`~/.zprofile` / `~/.bash_profile` start Hyprland through UWSM automatically.
If you use a display manager, select the Hyprland/UWSM session. You can also
start it manually from a TTY:

```bash
uwsm start hyprland.desktop
```

Caelestia starts automatically from Hyprland's `hyprland.start` hook. To restart
it manually inside Hyprland with the graphics settings for this machine:

```bash
sh ~/.config/caelestia/start.sh --restart
```

### 6. Verify the desktop

After logging in:

- **Terminal:** `Super + Enter` opens Kitty. On VirGL VMs the wrapper
  `~/.local/bin/kitty` forces Mesa software rendering for Kitty only; check
  `~/.config/caelestia/machine.env` contains `CAELESTIA_VIRGL_WORKAROUND=1`.
- **Graphics scoping:** on VirGL VMs, Quickshell runs on VirGL while Kitty uses
  software rendering. Kitty’s config removes `LIBGL_ALWAYS_SOFTWARE` from
  programs launched inside it, and `~/.config/caelestia/start.sh` clears it
  before restarting Quickshell. Every drawer’s `PanelBg` is detached from the
  blob group while its panel is hidden, so closed panels cannot keep the
  deformation springs ticking (which caused flicker and ~250% CPU after a
  drawer had been opened).
- **Kitty appearance:** matches Foot's font, size, opacity, blur, padding,
  and palette, with cursor trails enabled. The Kitty wrapper converts the saved
  Caelestia palette to `caelestia-theme.conf` before the window is mapped, so
  new windows start in the current scheme without a default-theme flash; the
  generated file is not tracked. Foot and already-open Kitty windows still replay
  palette changes live. The installer adds `pyroclear` via Cargo, so `clear`
  uses `pyroclear --random` when available.
- **Clipboard over SSH:** the `copy` shell function sends a file (`copy FILE`)
  or piped stdin (`command | copy`) to the local clipboard via OSC 52, so it
  works through SSH without a shared X/Wayland clipboard. Inside tmux the
  sequence is wrapped for passthrough, which requires
  `set -g allow-passthrough on` in tmux.conf; very large payloads may exceed
  the terminal's OSC 52 size cap.
- **Desktop shell:** Caelestia bar/drawers should appear. `Super + Space`
  opens the launcher, `Super + A` the dashboard, `Super + W` / `Super + comma`
  Caelestia settings (Nexus), and `Super + Escape` the session menu.
- **Wallpaper/theme:** the default wallpaper comes from
  `~/Pictures/Wallpapers/dedsec-4.jpg`; change wallpaper and scheme in
  Caelestia Nexus. `Super + Shift + W` opens the HyprQuickPaper wallpaper
  picker (using Caelestia's `caelestia wallpaper` command), and
  `Super + Ctrl + W` opens the picker's layout settings. Starship follows
  the saved Caelestia palette automatically, and idle Zsh prompts redraw in
  place when the theme changes instead of waiting for Enter. The optional
  standalone picker is also available as
  `python ~/.config/caelestia/wallpaper-picker.py`. The
  `~/.local/bin/caelestia` wrapper applies the same colourfulness policy when
  Caelestia chooses a smart wallpaper variant, so the right variant is used on
  the first palette apply and apps do not flash an intermediate theme. It also
  waits for the Quickshell wallpaper reveal to start (signalled through
  `wallpaper-reveal.txt`) before applying the palette, so Vim, the shell,
  OpenCode, and the desktop recolor with the transition instead of while the
  incoming image is still loading. The
  `wallpaper.postHook` in `~/.config/caelestia/cli.json` runs
  `caelestia-wallpaper-variant` as a fallback, which measures the new
  wallpaper's colourfulness and switches the dynamic scheme variant to
  `monochrome` for black-and-white wallpapers (giving white/black/grey themes)
  and back to `vibrant` for colourful ones. Immediately after updating the
  terminal palette, the wrapper runs `opencode-dynamic-theme` to signal
  interactive OpenCode TUIs to re-read it. The `theme.postHook` handles
  this refresh if the wrapper skipped it and sends
  `SIGWINCH` to Zsh processes so `TRAPWINCH` redraws idle prompts with the
  regenerated Starship palette. OpenCode uses its built-in `system` theme
  (`~/.config/opencode/cli.json`), which derives from that palette, so
  OpenCode follows desktop theme changes live like Neovim.
- **Keybind manager:** `Super + K` opens the hyprKCS overlay for viewing
  Hyprland keybinds. Launch it again (or press `Esc`) to close it, and use
  `--print` or `--search` when running `hyprkcs` from a terminal. Upstream
  hyprKCS does not parse Hyprland 0.55+ Lua configs yet (kosa12/hyprKCS#77),
  so the `~/.local/bin/hyprkcs` wrapper translates
  `~/.config/hypr/hyprland.lua` into a temporary `.conf` before launch.
  Editing inside hyprKCS is therefore temporary and does not update the Lua
  config.
- **Other shortcuts:** `Super + Shift + V` clipboard history, `Super + S`
  region screenshot, `Super + L` lock, and `Super + X` exits Hyprland.
- **Monitor settings:** stored in `~/.config/hypr/machine.lua`; adjust by
  editing that file or re-running the installer with `--monitor-mode` /
  `--monitor-scale`.
- **Neovim:** run `nvim`; plugins were restored from the lockfile. If plugin
  installation failed, open Neovim and run `:Lazy restore`.
  Run `:LspInfo` to check language servers. Rust uses rustaceanvim with
  `rust-analyzer` (available via `:MasonInstall rust-analyzer`). TypeScript 7
  uses its native language server; older installations use `ts_ls`.
  To test the deployed configuration from the repository root, run
  `nvim --headless -i NONE '+luafile tests/plugins.lua' +qa!` and
  `nvim --headless -i NONE '+luafile tests/keymaps.lua' +qa!`.

## Partial and config-only installs

For a server or a machine where I only want the shell or editor (no packages
or hyprKCS build):

```bash
bash install.sh --config-only --only shell
bash install.sh --config-only --only nvim
bash install.sh --config-only --only themes
bash install.sh --config-only --only desktop
```

Partial installs require `--config-only` (or `--dry-run`). Config-only
installs need Python 3.11+ and the relevant apps already installed; they can
be used on non-Arch Linux distributions. The `desktop` and `shell` groups
also expect `jq`, `lua`, `python-pillow`, `qt6-5compat`, and Quickshell;
`ffmpeg` is optional for video-wallpaper thumbnails. Video playback also
needs `mpvpaper`.

The config groups are `desktop`, `nvim`, `shell`, and `themes`.
Run `bash install.sh --help` for all options.

## Desktop maintenance

- If Caelestia stops loading after a system update (for example when `sndio`
  changes its library version), rebuild its native AUR packages and restart
  it from a desktop terminal:

  ```bash
  bash scripts/rebuild-caelestia.sh
  ```

  Add `--update-system` to upgrade Arch packages first, or `--no-start` to
  rebuild without restarting. The script rebuilds `libcava` before
  `caelestia-shell` and checks for missing libraries before starting. Run as
  your normal user; package installs prompt for sudo. Do not symlink
  incompatible `.so` versions.

- Rebuild hyprKCS without reinstalling packages:

  ```bash
  bash scripts/install-hyprkcs.sh
  ```

  The wrapper and Lua translator live in `bin/hyprkcs` and
  `bin/hyprkcs-lua-config.lua`; reinstall them with `bash install.sh
  --config-only --only shell` if you change them.

- Re-run the installer with `--config-only` to refresh copied configs while
  keeping machine-local monitor/GPU settings.

## Backups

Existing configs are saved in `~/.local/share/dotfiles-backups/`.
The installer prints the backup manifest path. To restore one, from this repo:

```bash
python scripts/deploy.py --restore "$HOME/.local/share/dotfiles-backups/TIMESTAMP/manifest.json"
```

Restore the newest backup first. Any edits made since installation are saved
in its `after-install/` folder. Restoring configs doesn't uninstall packages.

## Updating this repo

Configs are copied, not symlinked. After changing my live setup, I pull the
configs back into the repo with:

```bash
python scripts/snapshot.py --refresh
python scripts/check.py
git diff
```

Leave out `--wallpapers` to refresh configs (including Caelestia, OpenCode,
and HyprQuickPaper) while keeping the repo's existing wallpaper library and
default. `scripts/snapshot.py` skips `.git`, `__pycache__`, and machine-local
files. The snapshot only picks up the selected configs and themes, not app
profiles, credentials, or histories. `--wallpapers` imports the entire
wallpaper library into the repo and updates `assets/wallpaper.json`, so skip
it when that library is large or only stored locally.

## Credits

- [Caelestia](https://github.com/caelestia-dots/shell) for the desktop shell.
- [HyprQuickPaper](https://github.com/judeo-s/hyprquickpaper) (based on
  [ujjalsigdel/hyprquickpaper](https://github.com/ujjalsigdel/hyprquickpaper))
  for the wallpaper picker.
- [R7rainz/neovim-conf](https://github.com/R7rainz/neovim-conf) for the Neovim dashboard layout.

Included themes, wallpapers, and plugins belong to their respective authors.
