#!/usr/bin/env python3
"""把 src/ 拼成一个自包含的 index.html：脚本、logo、二维码全部内嵌，双击即可放映。

用法：python3 build.py
"""
import base64
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
LOGO = ROOT.parent / "brand" / "waytoagi-logo"
SITE = "https://www.waytoagi.com"


def uri(path, mime="image/svg+xml"):
    return "data:%s;base64,%s" % (mime, base64.b64encode(pathlib.Path(path).read_bytes()).decode())


def qr_uri(url, fg, bg):
    """用本机 qrencode 生成二维码；没有就留空，结尾页会自动不画。"""
    try:
        svg = subprocess.run(
            ["qrencode", "-t", "SVG", "-m", "2", "-l", "M", "--foreground=" + fg, "--background=" + bg, "-o", "-", url],
            check=True, capture_output=True,
        ).stdout
        return "data:image/svg+xml;base64," + base64.b64encode(svg).decode()
    except Exception as err:  # noqa: BLE001
        print("! 二维码未生成：", err)
        return ""


def main():
    files = sorted((SRC / "js").glob("*.js"))
    js = "\n".join(p.read_text(encoding="utf-8") for p in files)
    shell = (SRC / "shell.html").read_text(encoding="utf-8")
    loc = js.count("\n") + shell.count("\n") + 2
    tokens = {
        "ICON": uri(LOGO / "icon-darktile.svg"),
        "LOGO_CN_DARK": uri(LOGO / "trimmed" / "logo-cn-dark.svg"),
        "LOGO_CN_LIGHT": uri(LOGO / "trimmed" / "logo-cn-light.svg"),
        "LOGO_CN_LIGHT_DARKICON": uri(LOGO / "trimmed" / "logo-cn-light-darkicon.svg"),
        "QR": qr_uri(SITE, "0B0C10", "FFFFFF"),
        "LOC": "{:,}".format(loc),
    }
    html = shell.replace("%%JS%%", js)
    for key, val in tokens.items():
        html = html.replace("%%" + key + "%%", val)
    left = sorted(set(re.findall(r"%%[A-Z_]+%%", html)))
    if left:
        print("! 还有没替换的占位符：", left)
    out = ROOT / "index.html"
    out.write_text(html, encoding="utf-8")
    print("built %s · %d 个源文件 · %s 行 · %.0f KB" % (out.name, len(files), tokens["LOC"], out.stat().st_size / 1024))


if __name__ == "__main__":
    main()
