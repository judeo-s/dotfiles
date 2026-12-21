#!/usr/bin/env bash
set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
    printf '%s\n' 'Usage: bash scripts/install-hyprbind.sh' \
        'Build the pinned HyprBind release from source and install it to ~/.local/bin/hyprbind.'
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

repo_url="https://github.com/ry2x/HyprBind.git"
commit="c76181195b429ed4dc8513727ca307b431854828"
cache="${XDG_CACHE_HOME:-$HOME/.cache}/dotfiles-build"
source_dir="$cache/HyprBind"
target_dir="$cache/hyprbind-target"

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
    CARGO_TARGET_DIR="$target_dir" cargo build --release --locked
)
install -Dm755 "$target_dir/release/HyprBind" "$HOME/.local/bin/hyprbind"
printf 'Installed HyprBind to %s\n' "$HOME/.local/bin/hyprbind"
