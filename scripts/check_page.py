"""Browser check for the built page (optional; needs Python Playwright: pip install playwright && playwright install chromium).
Fails if the page logs an error or warning, makes any network request, or gives a wrong tier in either mode.
Then saves screenshots for the README."""
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
URL = (ROOT / 'docs' / 'index.html').as_uri()
OUT = ROOT / 'docs' / 'screenshots'


async def main():
    problems = []
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for scheme, w, h, name in [('light', 1360, 1000, 'desktop'), ('dark', 1360, 1000, 'desktop-dark'), ('light', 390, 860, 'phone')]:
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, color_scheme=scheme)
            page = await ctx.new_page()
            page.on('console', lambda m, n=name: problems.append(f'{n} console {m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e, n=name: problems.append(f'{n} page error: {e}'))
            page.on('request', lambda r, n=name: problems.append(f'{n} network request: {r.url}') if not r.url.startswith(('file:', 'data:', 'blob:')) else None)
            await page.goto(URL)
            await page.wait_for_timeout(500)

            # Business mode is the default and opens on test case TC02, which must match its approved result.
            if await page.get_attribute('body', 'data-mode') != 'biz':
                problems.append(f'{name}: Business mode is not the default')
            if await page.inner_text('#btn') != '3' or 'ok' not in (await page.get_attribute('#bexp', 'class')):
                problems.append(f'{name}: TC02 did not show tier 3 matching its approved result')
            await page.screenshot(path=str(OUT / f'{name}-business.png'), full_page=False)

            # Every one of the 42 test cases, loaded through the page, must match its approved result.
            ids = await page.eval_on_selector_all('#bizCase option[value^="TC"]', 'els => els.map(e => e.value)')
            bad = []
            for tid in ids:
                await page.select_option('#bizCase', tid)
                if 'ok' not in (await page.get_attribute('#bexp', 'class')):
                    bad.append(tid)
            if len(ids) != 42 or bad:
                problems.append(f'{name}: {len(ids)} cases in the page, not matching: {bad}')

            # Editing is reflected at once, and the follow-up question appears only when it matters.
            await page.select_option('#bizCase', 'TC03')
            if await page.is_visible('#bq-automated_decision'):
                problems.append(f'{name}: the automatic-decision follow-up shows when no decision about a person is made')
            await page.check('#bq-people_decision input[value="Y"]', force=True)
            await page.check('#bq-automated_decision input[value="Y"]', force=True)
            if await page.inner_text('#btn') != '4':
                problems.append(f'{name}: a solely automated decision did not give tier 4')

            # Describe box: fills answers, marks the rest, and the result is provisional until answered.
            await page.click('#breset')
            await page.fill('#bdesc', 'Summarise client contracts in Copilot so lawyers can check the key terms')
            await page.click('#bdescForm button[type=submit]')
            await page.wait_for_timeout(200)
            if 'provisional' not in (await page.inner_text('#btt')).lower() or not await page.is_checked('#bq-function input[value="Legal"]'):
                problems.append(f'{name}: describe box did not fill the function or did not mark the result provisional')
            await page.click('#btab-req')
            if not (await page.inner_text('#breq')).startswith('Subject: AI use-case approval request'):
                problems.append(f'{name}: approval request missing')
            if name == 'desktop':
                await page.screenshot(path=str(OUT / 'desktop-describe.png'))

            # Schools mode still works.
            await page.click('[data-mode=edu]')
            await page.wait_for_timeout(200)
            await page.fill('#desc', 'Year 9 pupils use a free chatbot to get feedback on history coursework')
            await page.click('#fillBtn')
            await page.wait_for_timeout(300)
            if await page.inner_text('#tn') != '4':
                problems.append(f'{name}: schools example did not give tier 4')
            await page.screenshot(path=str(OUT / f'{name}-schools.png'))
            await page.click('#v-reg')
            await page.wait_for_timeout(400)
            await page.screenshot(path=str(OUT / f'{name}-register.png'), full_page=(name != 'phone'))
            await ctx.close()
        await browser.close()
    print('\n'.join(problems) or 'Page check passed: both modes work, all 42 worked examples match in the page, the describe box and approval request work, no errors and no network requests.')
    sys.exit(1 if problems else 0)

asyncio.run(main())
