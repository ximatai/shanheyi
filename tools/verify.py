"""Exercise the bundled file offline through end-user controls, without a dev server."""

import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("page", nargs="?", type=Path, default=ROOT / "dist/index.html")
parser.add_argument(
    "--browser", choices=["chrome", "webkit", "chromium", "firefox"], default="chrome"
)
parser.add_argument("--shots", type=Path)
opts = parser.parse_args()
url = opts.page.resolve().as_uri()
if opts.shots:
    opts.shots.mkdir(parents=True, exist_ok=True)
errors, external, checks = [], [], []


def passed(msg):
    checks.append(msg)
    print("OK", msg, flush=True)


def inspect(page):
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on(
        "request",
        lambda req: external.append(req.url) if req.url.startswith(("http:", "https:")) else None,
    )
    page.set_default_timeout(5500)
    page.goto(url)
    page.wait_for_selector("#app[data-ready]")
    page.evaluate("document.fonts.ready")


def seek(page, t):
    page.locator("#progress").evaluate(
        "(n,t)=>{n.value=t;n.dispatchEvent(new Event('input',{bubbles:true}))}", t
    )


def now(page):
    return float(page.locator("#progress").input_value())


def snap(page, tag):
    if opts.shots:
        page.screenshot(path=opts.shots / f"{opts.browser}-{tag}.jpg", quality=95)


def settle(page):
    page.evaluate(
        "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))"
    )


def pause(page):
    settle(page)
    if page.locator("#play").get_attribute("title") == "暂停":
        page.locator("#play").click()
    settle(page)
    assert page.locator("#play").get_attribute("title") != "暂停"


def mode(page, which):
    expect(page.locator("#app")).to_have_attribute("data-mode", which)


def verification(page):
    assert page.evaluate("""()=>{
      let c=document.getElementById('map'),r=c.getBoundingClientRect()
      return !!(r.width>240&&r.height>145&&Math.abs(c.width/r.width-Math.min(2,devicePixelRatio))<.02)
    }"""), "canvas bounds"
    assert page.evaluate("""()=>['#app','.mast','footer','#world','#journey'].every(id=>{
        const n=document.querySelector(id), b=n.getBoundingClientRect()
        return b.x>=-1&&b.y>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&n.scrollWidth<=n.clientWidth+2
    })"""), "viewport clipping"
    assert page.evaluate("""()=>{
      const labels=Array.from(document.querySelectorAll('#chapters button')).map(b=>b.getBoundingClientRect())
      return labels.every((r,i)=>r.width>0&&(!i||labels[i-1].right<=r.left+1))
    }"""), "overlapping chapters"


def check_menu(page, name):
    menu = page.locator("#" + name + "-menu")
    expect(menu).to_be_visible()
    assert menu.evaluate("""n=>{
        const r = n.getBoundingClientRect()
        return r.left>=6 && r.top>=6 && r.width<=285 && r.right<=innerWidth-6 &&
          r.bottom<=innerHeight-6 && n.scrollWidth<=n.clientWidth+1 &&
          Array.from(n.querySelectorAll('button')).filter(b=>!b.hidden)
              .every(b=>b.scrollWidth<=b.clientWidth+1)
    }"""), "menu geometry: " + name


def desktop(browser):
    p = browser.new_page(
        viewport={"width": 1440, "height": 900}, offline=True, device_scale_factor=1
    )
    inspect(p)
    loc = p.locator

    def click(selector):
        loc(selector).click()

    assert p.title() == "山河弈 · 官渡之战"
    expect(loc(".wordmark b")).to_have_text("山河弈")
    expect(loc(".wordmark small")).to_be_visible()
    expect(loc(".wordmark small")).to_have_text("山河似局，古今为弈。")
    expect(loc("#elapsed")).to_have_text("00:00")
    verification(p)
    passed("离线单文件启动、画布尺寸")
    for i, start in enumerate([0, 16, 56, 72, 88, 104]):
        click(f'[data-chapter="{i}"]')
        expect(loc("#progress")).to_have_value(str(start))
        expect(loc("#chapterNo")).to_contain_text(str(i + 1).zfill(2))
        assert loc("#cues button").count() >= 2
        click("#storyNote")
        expect(loc("#reader")).to_be_visible()
        assert loc("#reader a").count() >= 2
        p.keyboard.press("Escape")
        expect(loc("#reader")).not_to_be_visible()
    passed("六章定位、史料入口、关闭阅读")
    for t in [0, 10, 21, 33, 36, 41, 41.25, 47, 56, 62, 79, 93, 99, 105.5, 115, 120]:
        seek(p, t)
        settle(p)
        snap(p, str(t))
    # Compare RGBA samples, never PNG encoder bytes. WebKit may differ by one
    # level in a channel when its graphics backend changes compositing paths.
    max_error = 0
    for t in [0, 10, 21, 26.51, 41.25, 49, 55, 65, 81, 92.75, 99, 105.5, 120]:
        seek(p, t)
        settle(p)
        error = loc("#map").evaluate(
            """(el,t)=>{
          // Reading the main Canvas repeatedly can itself change Chrome's
          // rendering backend. Inspect copies in a dedicated readback canvas.
          const tmp=document.createElement('canvas')
          tmp.width=el.width
          tmp.height=el.height
          const c=tmp.getContext('2d',{willReadFrequently:true})
          const sample=()=>{
            c.drawImage(el,0,0)
            return c.getImageData(0,0,el.width,el.height).data
          }
          const a=sample(),bar=document.getElementById('progress')
          for(const at of [74.4,32.1,t]){
            bar.value=at
            bar.dispatchEvent(new Event('input',{bubbles:true}))
          }
          const b=sample()
          let e=0
          for(let i=0;i<a.length;i++) e=Math.max(e,Math.abs(a[i]-b[i]))
          return e
        }""",
            t,
        )
        max_error = max(error, max_error)
        assert error <= (1 if opts.browser == "webkit" else 0), f"Random seek error {error} at {t}"
    passed(f"13 个时点正反向跳转的地图 RGBA 通道最大差值 {max_error}/255")
    seek(p, 41)
    assert loc(".unit").count() == 8
    assert loc(".unit.offscreen").count() >= 1
    assert loc("[data-follow=guan-yu] .kind").inner_text() == "骑"
    assert loc("[data-follow=zhang-liao] .kind").inner_text() == "步"
    expect(loc("[data-follow=guan-yu]")).to_have_attribute(
        "title", "跟随关羽　·　图示规模约为最长横条的 17%"
    )
    assert "最长横条的 17%" in loc("[data-follow=guan-yu]").get_attribute("aria-label")
    assert "全片最大" in loc("[data-follow=yuan-shao]").get_attribute("title")
    passed("兵种、画外标记与相对规模提示")
    click("[data-follow=guan-yu]")
    mode(p, "follow")
    expect(loc("#personInfo")).to_contain_text("关羽")
    p.wait_for_timeout(690)
    click("#personInfo")
    expect(loc("#readerTitle")).to_have_text("关羽")
    click("#closeReader")
    click("#plus")
    mode(p, "follow")
    snap(p, "follow")
    click("[data-follow=guan-yu]")
    mode(p, "auto")
    click("[data-follow=yan-liang]")
    seek(p, 44)
    mode(p, "auto")
    expect(loc("[data-follow=yan-liang]")).not_to_be_attached()
    passed("名册、头衔、跟随缩放、退场释放镜头")
    seek(p, 41)
    settle(p)
    b = loc("#map").bounding_box()
    x = b["x"] + b["width"] / 2
    y = b["y"] + b["height"] / 2
    p.mouse.click(
        x + (0.757 - 0.801) * 4330 * (b["height"] / 740),
        y + (0.504 - 0.456) * 1.227 * 4330 * (b["height"] / 740),
    )
    mode(p, "follow")
    expect(loc("#personInfo")).to_contain_text("关羽")
    click("#unfollow")
    p.wait_for_timeout(670)
    p.mouse.move(x - 60, y - 100)
    p.mouse.wheel(0, -170)
    mode(p, "free")
    p.mouse.down()
    p.mouse.move(x + 45, y, steps=7)
    p.mouse.up()
    seek(p, 99)
    mode(p, "free")
    click('[data-chapter="4"]')
    mode(p, "auto")
    passed("点击地图上的骑兵、滚轮、拖拽、跨章固定和恢复")
    click("#layers")
    check_menu(p, "layers")
    click("[data-layer=units]")
    expect(loc("[data-layer=units]")).to_have_attribute("aria-checked", "false")
    click("[data-layer=locator]")
    expect(loc("#locator")).to_be_visible()
    snap(p, "layers")
    click("[data-layer=locator]")
    p.keyboard.press("Escape")
    click("[data-follow=cao-cao]")
    mode(p, "follow")
    click("#layers")
    expect(loc("[data-layer=units]")).to_have_attribute("aria-checked", "true")
    click("[data-layer=units]")
    mode(p, "auto")
    click("[data-layer=units]")
    click("#layers")
    click("#sidebar")
    expect(loc("#side")).not_to_be_visible()
    click("#sidebar")
    expect(loc("#side")).to_be_visible()
    passed("图层重开、定位框、侧栏折叠")
    click("#rate")
    check_menu(p, "rate")
    click('[data-rate="1.5"]')
    expect(loc("#rate")).to_have_text("1.5×")
    click("#clips")
    check_menu(p, "clips")
    click("[data-repeat]")
    click('[data-clip="0"]')
    expect(loc("#clipTag")).to_contain_text("循环")
    assert 21 <= now(p) < 25
    seek(p, 53.94)
    p.wait_for_function("()=>Number(document.querySelector('#progress').value)<30")
    pause(p)
    assert 21 <= now(p) < 30
    seek(p, 67)
    expect(loc("#clipTag")).not_to_be_visible()
    click("#clips")
    click("[data-repeat]")
    click('[data-clip="2"]')
    seek(p, 105.94)
    expect(loc("#play")).to_have_attribute("title", "播放")
    assert now(p) == 106
    passed("倍速、区间循环、离开区间、单段停止")
    click("#play")
    p.wait_for_timeout(180)
    click("#help")
    expect(loc("#reader")).to_be_visible()
    expect(loc("#reader .signature")).to_contain_text("山河似局，古今为弈。")
    held = now(p)
    p.wait_for_timeout(180)
    assert now(p) == held
    snap(p, "help")
    click("#closeReader")
    p.wait_for_function("t=>Number(document.querySelector('#progress').value)>t", arg=held)
    pause(p)
    click("#archive")
    expect(loc("#reader details")).to_have_count(6)
    snap(p, "archive")
    click("#reader [open] [data-go]")
    expect(loc("#reader")).not_to_be_visible()
    pause(p)
    passed("阅读时暂停、恢复、选章重播")
    seek(p, 41)
    p.keyboard.press("ArrowRight")
    expect(loc("#progress")).to_have_value("46")
    p.keyboard.press("ArrowLeft")
    expect(loc("#progress")).to_have_value("41")
    p.keyboard.press("]")
    expect(loc("#progress")).to_have_value("56")
    click("#progress")
    assert abs(now(p) - 60) < 1
    p.keyboard.press("=")
    mode(p, "free")
    p.keyboard.press("0")
    mode(p, "auto")
    seek(p, 120)
    settle(p)
    verification(p)
    expect(loc("#endTag")).to_be_visible()
    click("[data-follow=yuan-tan]")
    mode(p, "follow")
    expect(loc("#endTag")).not_to_be_visible()
    expect(loc("#personInfo")).to_contain_text("袁谭")
    click("#unfollow")
    expect(loc("#endTag")).to_be_visible()
    p.keyboard.press("Space")
    p.wait_for_function("()=>+document.querySelector('#progress').value<5")
    pause(p)
    assert now(p) < 5
    passed("快捷键、时间轴点击、片尾重新播放")
    click("#fullscreen")
    p.wait_for_function(
        "()=>document.fullscreenElement || document.webkitFullscreenElement || document.querySelector('#app').classList.contains('immersive')"
    )
    click("#fullscreen")
    p.wait_for_function(
        "()=>!document.fullscreenElement && !document.webkitFullscreenElement && !document.querySelector('#app').classList.contains('immersive')"
    )
    p.goto(url + "?t=41")
    p.wait_for_selector("#app[data-ready]")
    expect(loc("#cueTitle")).to_have_text("两骑交会")
    passed("全屏进出和时间定位链接")
    p.close()


def touch(browser):
    p = browser.new_page(
        viewport={"width": 390, "height": 844}, offline=True, has_touch=True, device_scale_factor=2
    )
    inspect(p)
    loc = p.locator
    seek(p, 41)
    verification(p)
    snap(p, "mobile")
    for name in ["layers", "rate", "clips"]:
        loc("#" + name).tap()
        check_menu(p, name)
        snap(p, "mobile-" + name)
        p.keyboard.press("Escape")
        expect(loc("#" + name + "-menu")).not_to_be_visible()
    passed("三组菜单在桌面和手机中保持紧凑，无横向溢出")
    loc("#mobileRoster").tap()
    expect(loc("#roster")).to_be_visible()
    snap(p, "mobile-list")
    loc("[data-follow=guan-yu]").tap()
    mode(p, "follow")
    expect(loc("#roster")).not_to_be_visible()
    loc("#home").tap()
    mode(p, "auto")
    loc("#plus").tap()
    mode(p, "free")
    loc("#mode").tap()
    mode(p, "auto")
    passed("高像素密度、触控展开名册、触控跟随和复位")
    if opts.browser in ("chrome", "chromium"):
        # A native two-finger touch sequence on a fresh, isolated browser page.
        session = p.context.new_cdp_session(p)

        def touch_event(kind, points):
            session.send(
                "Input.dispatchTouchEvent",
                {
                    "type": kind,
                    "touchPoints": [
                        {"id": i + 1, "x": a, "y": b} for i, (a, b) in enumerate(points)
                    ],
                },
            )

        touch_event("touchStart", [(140, 252), (238, 252)])
        for d in (6, 14, 24, 34):
            touch_event("touchMove", [(140 - d, 252), (238 + d, 252)])
        touch_event("touchEnd", [])
        mode(p, "free")
        assert loc("#following").is_hidden()
        loc("#home").tap()
        mode(p, "auto")
        passed("双指缩放不会触发单击跟随")
        loc("#mobileRoster").tap()
        loc("[data-follow=guan-yu]").tap()
        mode(p, "follow")
        p.wait_for_timeout(670)
        before = loc("#ruler").inner_text()
        touch_event("touchStart", [(140, 252), (238, 252)])
        for d in (8, 16, 26, 37, 46, 56, 63, 72):
            touch_event("touchMove", [(140 - d, 252), (238 + d, 252)])
        touch_event("touchEnd", [])
        mode(p, "follow")
        expect(loc("#personInfo")).to_contain_text("关羽")
        assert before != loc("#ruler").inner_text() or loc("#plus").is_disabled()
        loc("#home").tap()
        mode(p, "auto")
        session.detach()
        passed("跟随主将时双指调整距离保留目标")
    for w, h in [
        (320, 568),
        (375, 667),
        (430, 932),
        (768, 1024),
        (844, 390),
        (667, 375),
        (896, 615),
        (912, 768),
        (1024, 680),
        (1280, 720),
        (1366, 768),
        (1536, 864),
        (1920, 1080),
    ]:
        p.set_viewport_size({"width": w, "height": h})
        seek(p, 41)
        settle(p)
        try:
            verification(p)
        except AssertionError as exc:
            raise AssertionError(f"{w} × {h} {exc}") from exc
        expect(loc(".wordmark b")).to_be_visible()
        if w >= 896 and h >= 560:
            expect(loc(".wordmark small")).to_be_visible()
        if w == 844:
            expect(loc("#caption")).to_be_visible()
            assert loc("#caption").inner_text() == loc("#body").inner_text()
            loc("#caption").tap()
            expect(loc("#roster")).to_be_visible()
            loc("#closeRoster").tap()
        if w in [320, 844, 1280, 1920]:
            snap(p, f"{w}x{h}")
    passed("13 档宽高切换无页面溢出")
    p.close()


def overlapping_units(browser):
    p = browser.new_page(
        viewport={"width": 1550, "height": 1000}, offline=True,
        device_scale_factor=1, reduced_motion="reduce",
    )
    inspect(p)
    # Recreate the map viewport where a Cao rider lies inside the coarse
    # rectangle of Wen Chou's formation, outside its visible soldiers.
    p.add_style_tag(content="#world {flex:none; width:1030px; height:740px}")
    p.wait_for_function("document.querySelector('#map').width === 1030 && "
                        "document.querySelector('#map').height === 740")
    seek(p, 63.5)
    settle(p)
    p.locator("#map").click(position={"x": 454.3, "y": 488})
    expect(p.locator("#personInfo")).to_contain_text("曹操")
    passed("延津重叠编组点选实际兵俑")
    p.close()


with sync_playwright() as pw:
    browser = (
        pw.chromium.launch(channel="chrome")
        if opts.browser == "chrome"
        else getattr(pw, opts.browser).launch()
    )
    try:
        desktop(browser)
        touch(browser)
        overlapping_units(browser)
        assert not errors, errors
        assert not external, external
        passed("无页面异常及外联请求")
        print(opts.browser, len(checks), "组验证通过", flush=True)
    finally:
        browser.close()
