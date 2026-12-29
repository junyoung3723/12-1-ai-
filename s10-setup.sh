#!/data/data/com.termux/files/usr/bin/sh
# S10 tunnel setup: cloudflared + SSH key
pkg install -y cloudflared || { pkg install -y tur-repo && pkg install -y cloudflared; }
mkdir -p "$HOME/.ssh"
chmod 700 "$HOME/.ssh"
touch "$HOME/.ssh/authorized_keys"
grep -q retsgo-s10 "$HOME/.ssh/authorized_keys" || echo 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIGgi1ftlP6nQFx4sCMA4kCHSHs5SD7w64qJEg6+ZeXkS retsgo-s10' >> "$HOME/.ssh/authorized_keys"
chmod 600 "$HOME/.ssh/authorized_keys"
termux-wake-lock 2>/dev/null
exec cloudflared tunnel --protocol http2 --url ssh://localhost:8022
