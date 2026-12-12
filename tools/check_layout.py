"""Check widget geometry in 15 viewport sizes and seven states.

Run 'npm run build' and 'npm run example' first. This script sets states using
the public controls and checks layout. Run verify.py for end-user gestures.
"""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
base = root / "dist"
parser = argparse.ArgumentParser()
parser.add_argument("--shots", type=Path)
args = parser.parse_args()
folder = args.shots
if folder:
    folder.mkdir(parents=True, exist_ok=True)
if not (base / "baima.html").is_file() or not (base / "index.html").is_file():
    raise SystemExit("请先运行 npm run build 和 npm run example")


def draw(p, t):
    p.locator("#progress").evaluate(
        "(el,t)=>{el.value=t;el.dispatchEvent(new Event('input',{bubbles:true}))}", t
    )


def settle(p):
    p.evaluate(
        "()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(1))))"
    )


def click(p, selector):
    p.eval_on_selector(selector, "e=>e.click()")
    settle(p)


def examine(p):
    return p.evaluate("""()=>{
        const findings=[],w=document.querySelector('#world').getBoundingClientRect()
        const boxes=['#observer','#zoom','#ruler','#following','#locator','#clipTag','#endTag','.compass'].map(
          id=>({id,r:document.querySelector(id).getBoundingClientRect()})
        ).filter(o=>o.r.width&&o.r.height)
        for(let i=0;i<boxes.length;i++){
          const {id,r}=boxes[i];
          if(r.left<w.left-1||r.right>w.right+1||r.top<w.top-1||r.bottom>w.bottom+1) findings.push(id+' out')
          for(let j=0;j<i;j++){
            const {id:k,r:q}=boxes[j]
            const dx=Math.min(r.right,q.right)-Math.max(r.left,q.left),dy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)
            if(dx>1&&dy>1)findings.push([id,k,Math.ceil(dx),Math.ceil(dy)])
          }
        }
        for (const id of ['#body','#chapterTitle','#cueTitle','#caption','#story','.mast','#journey']){
           let el=document.querySelector(id)
           if(!el.getClientRects().length)continue
           if(el.scrollWidth>el.clientWidth+2 && id!=='#caption')findings.push([id, 'overflow x',el.scrollWidth-el.clientWidth])
           if(el.scrollHeight>el.clientHeight+3 && id!=='#caption')findings.push([id, 'overflow y',el.scrollHeight-el.clientHeight])
        }
        return findings
    }""")


with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome")
    p = b.new_page(viewport={"width": 1440, "height": 900}, offline=True, reduced_motion="reduce")
    p.set_default_timeout(6000)
    p.goto((base / "baima.html").as_uri() + "?t=8")
    p.wait_for_selector("#app[data-ready]")
    assert p.locator("#chapters button").count() == 1 and p.locator("#groups .unit").count() == 2
    assert p.title().endswith("白马前奏")
    click(p, "[data-follow=first]")
    assert p.locator("#personInfo").inner_text().startswith("关羽")
    if folder:
        p.screenshot(path=folder / "baima-example.jpg", quality=95)
    print("最小剧本的章节、部队与跟随通过", flush=True)
    p.goto((base / "index.html").as_uri() + "?t=41")
    p.wait_for_selector("#app[data-ready]")
    cases = 0
    failures = []
    for w, h in [
        (320, 568),
        (360, 720),
        (375, 667),
        (390, 844),
        (428, 926),
        (540, 820),
        (568, 320),
        (667, 375),
        (844, 390),
        (768, 1024),
        (896, 615),
        (1024, 680),
        (1280, 720),
        (1440, 900),
        (1920, 1080),
    ]:
        p.set_viewport_size({"width": w, "height": h})
        settle(p)

        def check(label, w=w, h=h):
            global cases
            cases += 1
            faults = examine(p)
            if faults:
                failures.append((w, h, label, faults))
                print(w, h, label, faults, flush=True)
            if (
                folder
                and w in [320, 568, 390, 540, 896, 1440]
                and label in ["all", "clip", "follow", "end", "open"]
            ):
                p.screenshot(path=folder / f"overlay-{w}-{label}.jpg", quality=90)

        click(p, '[data-chapter="1"]')
        draw(p, 41)
        check("normal")
        click(p, "#layers")
        box = p.locator("#layers-menu").bounding_box()
        assert 185 <= box["width"] <= 222
        click(p, '[data-layer="locator"]')
        click(p, "#layers")
        check("open")
        click(p, '[data-clip="0"]')
        click(p, "#play")
        draw(p, 41)
        check("clip")
        click(p, '[data-follow="chunyu-qiong"]')
        check("all")
        click(p, '[data-layer="locator"]')
        click(p, "#exitClip")
        check("follow")
        click(p, "#home")
        draw(p, 120)
        check("end")
        click(p, '[data-follow="yuan-tan"]')
        check("tracking-end")
        click(p, '[data-chapter="0"]')
    print(cases, "组布局状态检查完成", flush=True)
    b.close()
    assert not failures, failures
