#!/bin/bash
export QT_QPA_PLATFORM_PLUGIN_PATH=/usr/lib/x86_64-linux-gnu/qt5/plugins/platforms
set -eu
D=/opt/slicer/5.12.4
export QT_QPA_PLATFORM=offscreen QT_QUICK_BACKEND=software QT_OPENGL=software QTWEBENGINE_CHROMIUM_FLAGS="--disable-gpu --disable-gpu-compositing --single-process"
export QTWEBENGINEPROCESS_PATH="$D/libexec/QtWebEngineProcess" QTWEBENGINE_RESOURCES_PATH="$D/resources" QTWEBENGINE_LOCALES_PATH="$D/share/QtTranslations/qtwebengine_locales"
export LD_LIBRARY_PATH="$D/lib/Slicer-5.12:$D/lib/Teem-1.12.0:$D/lib:$D/lib/Python/lib:/usr/lib/x86_64-linux-gnu"
exec /usr/bin/python3 -u "$@"
