# Use an installed UTF-8 locale so ZLE measures Starship's Unicode correctly.
export LANG=C.UTF-8

# History
HISTFILE=~/.zsh_history
HISTSIZE=10000
SAVEHIST=10000
setopt SHARE_HISTORY HIST_IGNORE_DUPS

# Completion
autoload -Uz compinit && compinit
zstyle ':completion:*' menu select
zstyle ':completion:*' matcher-list 'm:{a-z}={A-Z}'


#PROMPT='%F{blue}%~%f %# '

# rust binaries
export PATH="$HOME/.cargo/bin:$PATH"

# alias
if command -v eza >/dev/null 2>&1; then
    alias ls='eza --icons=auto --group-directories-first'
else
    alias ls='ls --color=auto'
fi
alias grep='grep --color=auto'
alias v='nvim'
if command -v pyroclear >/dev/null 2>&1; then
    alias clear='pyroclear --random'
fi

export EDITOR='nvim'

# opencode
export PATH="$HOME/.local/bin:$HOME/.opencode/bin:$PATH"

# Starship
command -v starship >/dev/null 2>&1 && eval "$(starship init zsh)"

# Caelestia's theme.postHook sends SIGWINCH after regenerating the Starship
# palette. Redraw the prompt in place so a theme change is visible immediately,
# without waiting for Enter, while preserving anything already typed.
TRAPWINCH() {
    if zle; then
        zle reset-prompt
    fi
}

# Caelestia recolors open terminals when the scheme changes. Replay the last
# saved palette in new Foot and Kitty windows so they start with the same colours.
caelestia_palette="${XDG_STATE_HOME:-$HOME/.local/state}/caelestia/sequences.txt"
if [[ -o interactive && -t 1 && -r "$caelestia_palette" ]] &&
    [[ "$TERM" == foot* || "$TERM" == xterm-kitty* || -n "${KITTY_WINDOW_ID:-}" ]]; then
    cat -- "$caelestia_palette"
fi
unset caelestia_palette

# Initialize ZLE plugins after the prompt; syntax highlighting must be last.
[[ -r /usr/share/zsh/plugins/zsh-autosuggestions/zsh-autosuggestions.zsh ]] && source /usr/share/zsh/plugins/zsh-autosuggestions/zsh-autosuggestions.zsh
[[ -r /usr/share/zsh/plugins/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh ]] && source /usr/share/zsh/plugins/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh

# Copy a file or piped stdin to the local clipboard over SSH via OSC 52.
# Usage: copy FILE  |  command | copy
# Wraps the sequence for tmux passthrough when $TMUX is set (tmux needs
# `set -g allow-passthrough on`); large payloads may be capped by the terminal.
copy() {
  local data
  if (( $# > 0 )); then
    if [[ ! -r $1 ]]; then
      print -u2 -- "copy: cannot read file: $1"
      return 1
    fi
    data=$(base64 < "$1" | tr -d '\n')
  elif [[ ! -t 0 ]]; then
    data=$(base64 | tr -d '\n')
  else
    print -u2 -- "usage: copy FILE | command | copy"
    return 1
  fi

  if [[ -n ${TMUX:-} ]]; then
    printf '\033Ptmux;\033\033]52;c;%s\007\033\\' "$data"
  else
    printf '\033]52;c;%s\033\\' "$data"
  fi
}
