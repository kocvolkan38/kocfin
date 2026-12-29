#!/bin/bash
# KocFin - Canlı AI Çoklu-Ajan Portföy & İşlem Odası Başlatıcı

echo "=========================================================="
echo "🚀 KocFin AI Portföy Simülasyonu Başlatılıyor..."
echo "=========================================================="

# 1. Backend kontrol ve hazırlık
cd "$(dirname "$0")"

if [ ! -d "backend/.venv" ]; then
    echo "📦 Backend sanal ortamı kuruluyor..."
    cd backend && uv venv && uv pip install -r requirements.txt && cd ..
fi

# 2. Frontend build kontrolü
if [ ! -d "frontend/dist" ]; then
    echo "🔨 Frontend derleniyor..."
    cd frontend && npm install && npm run build && cd ..
fi

echo "=========================================================="
echo "🌐 KocFin Hizmeti Başlatılıyor: http://0.0.0.0:${PORT:-8001}"
echo "🎮 Canlı Trading Floor, Türkiye Saati ve Arcade Modu Aktif"
echo "=========================================================="

cd backend
HOST="${HOST:-0.0.0.0}"
PORT="${PORT:-8001}"
.venv/bin/python3 -m uvicorn main:app --host "$HOST" --port "$PORT" --timeout-graceful-shutdown 1

