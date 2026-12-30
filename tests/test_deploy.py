"""Exercise backup/restore and machine settings in disposable home directories."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class DeployTests(unittest.TestCase):
    def deploy(self, home, *args):
        return subprocess.run(
            [sys.executable, str(ROOT / "scripts/deploy.py"), "--home", str(home), *args],
            text=True, capture_output=True, check=True,
        )

    def test_dry_run_does_not_write(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            self.deploy(home, "--dry-run", "--graphics", "native")
            self.assertEqual(list(home.iterdir()), [])

    def test_backup_and_restore_existing_and_new_configs(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            original = home / ".config/foot"
            original.mkdir(parents=True)
            (original / "mine.ini").write_text("original settings\n")
            self.deploy(home, "--only", "shell")
            self.assertTrue((original / "foot.ini").exists())
            self.assertFalse((original / "mine.ini").exists())
            manifest = next((home / ".local/share/dotfiles-backups").glob("*/manifest.json"))
            (original / "new-edit.ini").write_text("keep this edit\n")
            self.deploy(home, "--restore", str(manifest))
            self.assertEqual((original / "mine.ini").read_text(), "original settings\n")
            self.assertFalse((home / ".config/kitty").exists())
            self.assertTrue((manifest.parent / "after-install/.config/foot/new-edit.ini").exists())

    def test_repeat_install_preserves_previous_machine_config(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            self.deploy(home, "--only", "desktop", "--graphics", "virgl", "--monitor-mode", "1920x1080@60")
            settings = home / ".config/caelestia/machine.env"
            self.assertIn("=1", settings.read_text())
            self.assertIn("1920x1080@60", (home / ".config/hypr/machine.lua").read_text())
            self.deploy(home, "--only", "desktop", "--graphics", "native")
            self.assertIn("=0", settings.read_text())
            manifests = sorted((home / ".local/share/dotfiles-backups").glob("*/manifest.json"))
            self.deploy(home, "--restore", str(manifests[-1]))
            self.assertIn("=1", settings.read_text())
            self.assertFalse((home / ".config/nvim").exists())

    def test_themes_leave_application_profiles_intact(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            profile = home / ".config/vesktop/settings.json"
            profile.parent.mkdir(parents=True)
            profile.write_text('{"my_setting": true}\n')
            self.deploy(home, "--only", "themes")
            self.assertEqual(json.loads(profile.read_text()), {"my_setting": True})
            self.assertTrue((profile.parent / "themes/caelestia.theme.css").exists())

    def test_quickshell_deployments_preserve_siblings(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            picker = home / ".config/quickshell/my-custom-picker/picker.qml"
            picker.parent.mkdir(parents=True)
            picker.write_text("custom picker\n")
            self.deploy(home, "--only", "desktop", "--graphics", "native")
            self.assertEqual(picker.read_text(), "custom picker\n")
            self.assertTrue((home / ".config/quickshell/caelestia/shell.qml").is_file())
            self.assertTrue(
                (home / ".config/quickshell/caelestia/modules/background/wallpaper-reveal.frag.qsb").is_file()
            )
            self.assertTrue((home / ".config/quickshell/hyprquickpaper/shell.qml").is_file())
            self.assertTrue((home / ".config/quickshell/hyprquickpaper/settings.qml").is_file())
            self.assertTrue((home / ".config/quickshell/hyprquickpaper/thumbnail.py").is_file())
            self.assertTrue((home / ".config/quickshell/hyprquickpaper/config.json").is_file())

    def test_starship_points_at_generated_theme_palette(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            self.deploy(home, "--only", "shell")
            link = home / ".config/starship.toml"
            generated = home / ".local/state/caelestia/theme/starship.toml"
            self.assertTrue(link.is_symlink())
            self.assertEqual(link.resolve(), generated.resolve())
            self.assertTrue(link.is_file())

    def test_kitty_wrapper_is_deployed_executable(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            self.deploy(home, "--only", "shell")
            wrapper = home / ".local/bin/kitty"
            self.assertTrue(wrapper.is_file())
            self.assertTrue(os.access(wrapper, os.X_OK))
            self.assertIn("LIBGL_ALWAYS_SOFTWARE", wrapper.read_text())
            self.assertIn("machine.env", wrapper.read_text())
            self.assertIn("sequences.txt", wrapper.read_text())
            self.assertIn("caelestia-theme.conf", wrapper.read_text())
            self.assertIn("$HOME/.local/bin", (home / ".zshrc").read_text())
            zshrc = (home / ".zshrc").read_text()
            self.assertIn("KITTY_WINDOW_ID", zshrc)
            self.assertIn("pyroclear --random", zshrc)
            self.assertIn("copy()", zshrc)
            self.assertIn("]52;c;", zshrc)

    def test_wallpaper_variant_hook_is_deployed(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            self.deploy(home, "--only", "all")
            hook = home / ".local/bin/caelestia-wallpaper-variant"
            self.assertTrue(hook.is_file())
            self.assertTrue(os.access(hook, os.X_OK))
            text = hook.read_text()
            self.assertIn("THUMBNAIL_PATH", text)
            self.assertIn("monochrome", text)
            self.assertIn("vibrant", text)
            cli = (home / ".config/caelestia/cli.json").read_text()
            self.assertIn("caelestia-wallpaper-variant", cli)
            wrapper = home / ".local/bin/caelestia"
            self.assertTrue(wrapper.is_file())
            self.assertTrue(os.access(wrapper, os.X_OK))
            wrapper_text = wrapper.read_text()
            self.assertIn("wallpaper.get_variant", wrapper_text)
            self.assertIn("monochrome", wrapper_text)
            self.assertIn("vibrant", wrapper_text)
            self.assertIn("wallpaper-reveal.txt", wrapper_text)
            self.assertIn("wallpaper_cmd.set_wallpaper", wrapper_text)
            services = (home / ".config/quickshell/caelestia/services/Wallpapers.qml").read_text()
            self.assertIn("wallpaper-reveal.txt", services)
            self.assertIn("markRevealStarted", services)
            background = (home / ".config/quickshell/caelestia/modules/background/Wallpaper.qml").read_text()
            self.assertIn("Wallpapers.markRevealStarted(path)", background)

    def test_opencode_system_theme_refreshes_live(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            self.deploy(home, "--only", "all")
            script = home / ".local/bin/opencode-dynamic-theme"
            self.assertTrue(script.is_file())
            self.assertTrue(os.access(script, os.X_OK))
            cli = json.loads((home / ".config/opencode/cli.json").read_text())
            self.assertEqual(cli["theme"], {"name": "system", "mode": "system"})
            hooks = (home / ".config/caelestia/cli.json").read_text()
            self.assertIn("opencode-dynamic-theme", hooks)
            self.assertIn("pkill -WINCH -x zsh", hooks)
            zshrc = (home / ".zshrc").read_text()
            self.assertIn("TRAPWINCH()", zshrc)
            self.assertIn("zle reset-prompt", zshrc)

            proc = home / "proc"
            def process(pid, comm, argv, stdin):
                entry = proc / str(pid)
                (entry / "fd").mkdir(parents=True)
                (entry / "comm").write_text(comm + "\n")
                (entry / "cmdline").write_bytes(b"\0".join(arg.encode() for arg in argv) + b"\0")
                os.symlink(stdin, entry / "fd/0")
            process(101, "opencode", ["opencode", "-s", "ses_test"], "/dev/pts/0")
            process(102, "opencode", ["opencode", "serve", "--service"], "/dev/pts/1")
            process(103, "opencode", ["opencode", "serve", "--service"], "/dev/null")
            process(104, "opencode-pty", ["opencode-pty", "daemon"], "/dev/pts/2")
            env = dict(
                os.environ,
                OPENCODE_THEME_PROC=str(proc),
                OPENCODE_THEME_REFRESH_DELAY="0",
            )
            result = subprocess.run(
                [str(script), "--dry-run"], text=True, capture_output=True, check=True, env=env,
            )
            self.assertEqual(result.stdout.split(), ["101"])

    def test_virgl_graphics_are_scoped(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            self.deploy(home, "--only", "all")
            start = home / ".config/caelestia/start.sh"
            self.assertIn("unset LIBGL_ALWAYS_SOFTWARE", start.read_text())
            kitty = home / ".config/kitty/kitty.conf"
            self.assertIn("globinclude virgl-${CAELESTIA_VIRGL_WORKAROUND}.conf", kitty.read_text())
            fragment = home / ".config/kitty/virgl-1.conf"
            self.assertTrue(fragment.is_file())
            text = fragment.read_text()
            self.assertIn("env LIBGL_ALWAYS_SOFTWARE", text)
            self.assertIn("env CAELESTIA_VIRGL_WORKAROUND", text)

    def test_panel_backgrounds_detach_when_hidden(self):
        source = ROOT / "config/quickshell/caelestia/modules/drawers/ContentWindow.qml"
        text = source.read_text()
        # Every PanelBg must leave the blob group while its panel is hidden.
        self.assertEqual(text.count("group: visible ? blobGroup : null"), 8)

    def test_full_install_restores_wallpaper_and_lockfile(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            self.deploy(home, "--graphics", "native")
            lock = json.loads((home / ".config/nvim/lazy-lock.json").read_text())
            self.assertIn("alpha-nvim", lock)
            selected = json.loads((ROOT / "assets/wallpaper.json").read_text())["file"]
            path = home / ".local/state/caelestia/wallpaper/path.txt"
            self.assertEqual(path.read_text().strip(), str(home / "Pictures/Wallpapers" / selected))
            self.assertTrue(Path(path.read_text().strip()).is_file())
            self.assertIn('require("machine")', (home / ".config/hypr/hyprland.lua").read_text())
            self.assertTrue((home / ".config/caelestia/templates/starship.toml").is_file())
            self.assertTrue((home / ".config/starship.toml").is_symlink())

    def test_invalid_scale_does_not_write(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            with self.assertRaises(subprocess.CalledProcessError):
                self.deploy(home, "--monitor-scale", "nan")
            self.assertEqual(list(home.iterdir()), [])

    def test_missing_backup_is_detected_before_any_restore(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            original = home / ".config/foot"
            original.mkdir(parents=True)
            (original / "mine.ini").write_text("original\n")
            self.deploy(home, "--only", "shell")
            manifest = next((home / ".local/share/dotfiles-backups").glob("*/manifest.json"))
            (manifest.parent / "original/.config/foot/mine.ini").unlink()
            (manifest.parent / "original/.config/foot").rmdir()
            installed = (original / "foot.ini").read_text()
            with self.assertRaises(subprocess.CalledProcessError):
                self.deploy(home, "--restore", str(manifest))
            self.assertEqual((original / "foot.ini").read_text(), installed)
            self.assertTrue((home / ".zshrc").exists())
            self.assertFalse((manifest.parent / "after-install").exists())

    def test_default_reinstall_preserves_local_machine_settings(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            self.deploy(home, "--only", "desktop", "--graphics", "virgl")
            display = home / ".config/hypr/machine.lua"
            custom = 'return { mode = "2560x1440@144", scale = 1.5, output = "DP-1" }\n'
            display.write_text(custom)
            self.deploy(home, "--only", "desktop")
            self.assertEqual(display.read_text(), custom)
            self.assertIn("=1", (home / ".config/caelestia/machine.env").read_text())

    def test_invalid_parent_fails_before_replacing_other_configs(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            (home / ".config").mkdir()
            (home / ".config/vesktop").write_text("not a directory\n")
            with self.assertRaises(subprocess.CalledProcessError):
                self.deploy(home, "--only", "themes")
            self.assertFalse((home / ".config/BetterDiscord").exists())
            self.assertFalse((home / ".local/share/dotfiles-backups").exists())


if __name__ == "__main__":
    unittest.main()
