#!/usr/bin/env bash
set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
    printf '%s\n' 'Usage: bash scripts/install-hyprkcs.sh' \
        'Build the pinned hyprKCS release from source and install it to ~/.local/libexec/hyprkcs (launched via ~/.local/bin/hyprkcs).'
    exit 0
fi
if (($#)); then
    printf 'Unknown option: %s\n' "$1" >&2
    exit 2
fi
if (( EUID == 0 )); then
    printf 'Run as your normal user, not root.\n' >&2
    exit 1
fi
for command in git cargo install; do
    if ! command -v "$command" >/dev/null 2>&1; then
        printf 'Missing build command: %s\n' "$command" >&2
        exit 1
    fi
done

repo_url="https://github.com/kosa12/hyprKCS.git"
commit="ba77f586c6938de44c5395d595477808db153862"
cache="${XDG_CACHE_HOME:-$HOME/.cache}/dotfiles-build"
source_dir="$cache/hyprKCS"
target_dir="$cache/hyprkcs-target"

mkdir -p "$cache"
if [[ ! -d "$source_dir/.git" ]]; then
    git clone "$repo_url" "$source_dir"
fi
if ! git -C "$source_dir" cat-file -e "$commit^{commit}" 2>/dev/null; then
    git -C "$source_dir" fetch origin "$commit"
fi
git -C "$source_dir" checkout --force --detach "$commit"
git -C "$source_dir" clean -fdx
(
    cd "$source_dir"
    # The v1.25.6 tag's Cargo.lock still records version 1.25.5, so let Cargo
    # refresh the lockfile instead of passing --locked.
    CARGO_TARGET_DIR="$target_dir" cargo build --release
)
install -Dm755 "$target_dir/release/hyprkcs" "$HOME/.local/libexec/hyprkcs"
install -Dm644 "$source_dir/hyprkcs.desktop" "$HOME/.local/share/applications/hyprkcs.desktop"
install -Dm644 "$source_dir/assets/hyprkcs.svg" "$HOME/.local/share/icons/hicolor/scalable/apps/hyprkcs.svg"
printf 'Installed hyprKCS to %s (launch via ~/.local/bin/hyprkcs)\n' "$HOME/.local/libexec/hyprkcs"
