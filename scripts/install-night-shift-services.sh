#!/bin/sh
# Installs gnome-night-shift (and nocturne-shift) with pipx and starts the
# timers. Safe to run again: it upgrades an existing install.
set -eu

EXTENSION_DIR="$HOME/.local/share/gnome-shell/extensions/night-shift@christophermca.github.io"
# The first gnome-night-shift that needs neither PyGObject nor Geoclue's
# where-am-i demo: it installs with plain pipx, on any Python pipx uses
MIN_VERSION="2.2.0"

##
# message() Includes a marker before the message.
# 033[1m == bold; %s = string; 033[0m = reset
##
message() { printf '\033[1m%s\033[0m\n' "$*"; }

if [ ! -d "$EXTENSION_DIR" ]; then
  message "Install the Night Shift extension first:"
  echo "  https://extensions.gnome.org/extension/10653/night-shift/"
  exit 1
fi

if ! command -v pipx >/dev/null 2>&1; then
  message "Installing pipx (needs your password)..."
  if command -v apt-get >/dev/null 2>&1; then
    sudo apt-get install -y pipx
  elif command -v dnf >/dev/null 2>&1; then
    sudo dnf install -y pipx
  elif command -v pacman >/dev/null 2>&1; then
    sudo pacman -S --needed --noconfirm python-pipx
  elif command -v zypper >/dev/null 2>&1; then
    sudo zypper install -y python3-pipx
  else
    message "Install pipx with your package manager, then run this again."
    exit 1
  fi
fi

if pipx list --short 2>/dev/null | grep -q '^gnome-night-shift '; then
  message "Upgrading gnome-night-shift..."
  pipx upgrade gnome-night-shift
else
  message "Installing gnome-night-shift..."
  pipx install "gnome-night-shift>=$MIN_VERSION"
fi

bin_dir=$(pipx environment --value PIPX_BIN_DIR)
message "Starting the timers..."
"$bin_dir/gnome-night-shift" services setup

message "Done. Night Shift will switch light and dark at sunrise and sunset."
