import os
import sys
import webview

base_dir = getattr(sys, '_MEIPASS', os.path.dirname(os.path.abspath(__file__)))
html_path = os.path.join(base_dir, "index.html")

webview.create_window(
    "EXODUS-9 // 100,000 KM Expedition",
    f"file:///{html_path.replace(os.sep, '/')}",
    fullscreen=True
)
webview.start()
