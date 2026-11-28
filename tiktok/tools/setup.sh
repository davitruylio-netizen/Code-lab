#!/usr/bin/env bash
# Prepara um container novo para produzir videos do canal. Idempotente.
set -e
pip install -q kokoro-onnx soundfile 2>&1 | grep -v WARNING || true
K="${KOKORO_DIR:-$HOME/.cache/kokoro}"; mkdir -p "$K"
B=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -s "$K/kokoro-v1.0.onnx" ] || curl -sL -o "$K/kokoro-v1.0.onnx" "$B/kokoro-v1.0.onnx"
[ -s "$K/voices-v1.0.bin" ] || curl -sL -o "$K/voices-v1.0.bin" "$B/voices-v1.0.bin"
# Skills HyperFrames (HeyGen), versao fixada
if [ ! -f "$HOME/.claude/skills/hyperframes/SKILL.md" ]; then
  T=$(mktemp -d); GIT_LFS_SKIP_SMUDGE=1 git clone -q https://github.com/heygen-com/hyperframes "$T/hf"
  git -C "$T/hf" checkout -q b639c2edfed4db6e30dd82bd3f036f95271917c1 2>/dev/null || true
  mkdir -p "$HOME/.claude/skills"; cp -r "$T/hf/skills/"* "$HOME/.claude/skills/"; rm -rf "$T"
fi
echo "HF=node $HOME/.claude/skills/hyperframes/scripts/plugin-cli.mjs"
