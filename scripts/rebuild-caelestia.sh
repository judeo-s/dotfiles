#!/usr/bin/env bash
# Rebuild Caelestia and its native visualiser after system library changes.
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
update_system=0
start_shell=1

while (($#)); do
    case "$1" in
        --update-system) update_system=1 ;;
        --no-start) start_shell=0 ;;
        -h|--help)
            printf '%s\n' 'Usage: bash scripts/rebuild-caelestia.sh [--update-system] [--no-start]' \
                '  --update-system  Run a full pacman upgrade before rebuilding' \
                '  --no-start       Do not restart Caelestia after rebuilding'
            exit 0 ;;
        *) printf 'Unknown option: %s\n' "$1" >&2; exit 2 ;;
    esac
    shift
done

if (( EUID == 0 )); then
    printf 'Run as your normal user; makepkg will ask for sudo when installing.\n' >&2
    exit 1
fi
source /etc/os-release
if [[ "${ID:-}" != arch && "${ID:-}" != archarm && " ${ID_LIKE:-} " != *" arch "* ]]; then
    printf 'This script requires Arch Linux or Arch Linux ARM.\n' >&2
    exit 1
fi
for command in git makepkg pacman python3; do
    command -v "$command" >/dev/null || { printf 'Missing command: %s\n' "$command" >&2; exit 1; }
done
if (( update_system )); then
    sudo pacman -Syu
fi

cache="${XDG_CACHE_HOME:-$HOME/.cache}/dotfiles-build"
mkdir -p "$cache"
workdir="$(mktemp -d "$cache/rebuild-caelestia.XXXXXX")"
finish() {
    status=$?
    if (( status == 0 )); then
        rm -rf -- "$workdir"
    else
        printf 'Build files retained for troubleshooting: %s\n' "$workdir" >&2
    fi
}
trap finish EXIT
for package in libcava caelestia-shell; do
    directory="$workdir/$package"
    git clone "https://aur.archlinux.org/$package.git" "$directory"
    if [[ "$package" == libcava && "$(uname -m)" == aarch64 ]]; then
        python3 "$ROOT/scripts/patch-aur.py" "$directory/PKGBUILD"
    fi
    printf '\nRebuilding %s against current libraries...\n' "$package"
    (cd "$directory" && env LC_ALL=C.UTF-8 makepkg --syncdeps --install --force)
done

library_dir=/usr/lib/qt6/qml/Caelestia
if [[ ! -f "$library_dir/Services/libcaelestia-servicesplugin.so" ]]; then
    printf 'Caelestia services plugin not found in %s\n' "$library_dir" >&2
    exit 1
fi
while IFS= read -r -d '' library; do
    dependencies="$(ldd "$library")"
    missing="$(grep -F 'not found' <<< "$dependencies" || true)"
    if [[ -n "$missing" ]]; then
        printf 'Missing libraries in %s:\n%s\n' "$library" "$missing" >&2
        exit 1
    fi
done < <(find "$library_dir" -type f -name '*.so' -print0)
printf 'Caelestia libraries: all dependencies found.\n'

if (( start_shell )); then
    if [[ -n "${HYPRLAND_INSTANCE_SIGNATURE:-}" ]]; then
        start="${XDG_CONFIG_HOME:-$HOME/.config}/caelestia/start.sh"
        if [[ ! -r "$start" ]]; then
            printf 'Startup script not found: %s\n' "$start" >&2
            exit 1
        fi
        sh "$start" --restart
    else
        printf 'Not inside Hyprland; Caelestia will start on your next login.\n'
    fi
fi
